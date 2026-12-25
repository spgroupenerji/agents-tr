#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { PLATFORM_ADLARI, PLATFORM_YOLLARI } from './mcp-tarifleri.mjs';
import { UYARLANAN_BECERILER } from './beceri-uyarla.mjs';
import { damgaUret } from './surum.mjs';
import { manifestYolu, runtimeDosyalariKok, runtimeDurumu, runtimeUygula } from './cli-kopya.mjs';
import { VARSAYILAN_KAYNAK, depoBilgisi, kaynakHazirla, klonla, shimKur } from './cli-depo.mjs';

const KULLANIM = [
  'Kullanım: agents-tr <init|sync|status|doctor> [seçenekler]',
  '  init   --depo <dizin> --kaynak <url|dizin> --tag <vYYYYMMDDHHMM> --platform a,b --proje <dizin>',
  '  sync   --depo <dizin> --tag <etiket> --platform a,b --proje <dizin> [--check] [--json]',
  '  status --depo <dizin> --platform a,b --proje <dizin> [--json]',
  '  doctor --depo <dizin> --platform a,b [--canli] [--json]',
  '  ortak: --ev <dizin> --kok <dizin> --maskesiz --shim-yok'
].join('\n');

function varsayilanlar(ev) {
  return { ev, kok: path.join(ev, '.agents', 'agents-tr'), depo: path.join(ev, '.agents', 'agents-tr-repo') };
}

function maskele(metin, ev, maskesiz) {
  if (maskesiz) return String(metin);
  const kok = path.resolve(ev);
  return String(metin).split(kok).join('%USERPROFILE%').split(kok.replace(/\\/g, '/')).join('%USERPROFILE%');
}

function platformlarCoz({ platform = '', ev, kok }) {
  const secilen = String(platform || '').split(',').map((p) => p.trim()).filter(Boolean);
  if (secilen.length) {
    for (const p of secilen) if (!PLATFORM_ADLARI.includes(p)) throw new Error('Bilinmeyen platform: ' + p + ' (beklenen: ' + PLATFORM_ADLARI.join(', ') + ')');
    return [...new Set(secilen)];
  }
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(kok, 'kurulum.json'), 'utf8'));
    const mevcut = Array.isArray(manifest.platformlar) ? manifest.platformlar.filter((p) => PLATFORM_ADLARI.includes(p)) : [];
    if (mevcut.length) return [...new Set(mevcut)];
  } catch { /* manifest yoksa dizin algılamasına geçilir */ }
  const tespit = [];
  if (fs.existsSync(path.join(ev, '.zcode'))) tespit.push('zcode');
  if (fs.existsSync(path.join(ev, '.gemini'))) tespit.push('antigravity');
  if (fs.existsSync(path.join(ev, '.config', 'opencode'))) tespit.push('opencode');
  if (tespit.length) return tespit;
  throw new Error('Platform belirlenemedi; --platform zcode,antigravity,opencode verin');
}

function projeCoz(proje) {
  if (proje) return path.resolve(proje);
  const cwd = process.cwd();
  return fs.existsSync(path.join(cwd, '.serena', 'project.yml')) ? cwd : '';
}

function calistirNode(betik, args, { env, cwd } = {}) {
  const sonuc = spawnSync(process.execPath, [betik, ...args], { cwd, encoding: 'utf8', env: env || process.env });
  return {
    kod: sonuc.status === null ? 1 : sonuc.status,
    cikti: (sonuc.stdout || '').trim(),
    hata: (sonuc.stderr || '').trim()
  };
}

function hataOzeti(sonuc) {
  return (sonuc.hata || sonuc.cikti || '').split(/\r?\n/).slice(-8).join('\n').slice(0, 2000);
}

function ajanYazCalistir({ depo, kip, platformlar, ev, kok, tag }) {
  const args = [kip, '--platform', platformlar.join(','), '--ev', ev, '--kok', kok, '--depo', depo, ...(tag ? ['--surum', tag] : [])];
  const sonuc = calistirNode(path.join(depo, 'araclar', 'ajan-yaz.mjs'), args, { cwd: depo });
  if (sonuc.kod !== 0) throw new Error('ajan-yaz ' + kip + ' başarısız: ' + hataOzeti(sonuc));
  return { kod: sonuc.kod, cikti: sonuc.cikti };
}

function serenaCalistir({ depo, proje, kuruCalisma = false }) {
  if (!proje) return null;
  const args = ['--proje', proje, ...(kuruCalisma ? ['--kuru-calisma'] : []), '--json'];
  const sonuc = calistirNode(path.join(depo, 'araclar', 'serena-proje.mjs'), args, { cwd: depo });
  if (sonuc.kod !== 0) throw new Error('serena-proje başarısız: ' + hataOzeti(sonuc));
  try { return JSON.parse(sonuc.cikti); } catch { return { kod: sonuc.kod, cikti: sonuc.cikti }; }
}

function beceriCalistir({ depo, ev, kip = 'uygula', kuruCalisma = false }) {
  const args = ['--kok', path.join(ev, '.agents', 'skills'), ...(kip === 'denetle' ? ['--denetle'] : []), ...(kuruCalisma ? ['--kuru-calisma'] : []), '--json'];
  const sonuc = calistirNode(path.join(depo, 'araclar', 'beceri-uyarla.mjs'), args, { cwd: depo });
  if (kip !== 'denetle' && sonuc.kod !== 0) throw new Error('beceri-uyarla başarısız: ' + hataOzeti(sonuc));
  try { return JSON.parse(sonuc.cikti); } catch { return { kod: sonuc.kod, cikti: sonuc.cikti }; }
}

function dogrulaEnv(ev) {
  return { ...process.env, HOME: ev, USERPROFILE: ev };
}

function dogrulaArgs({ platformlar = [], canli = false, json = false } = {}) {
  return ['--cevre', ...(platformlar.length ? ['--platform', platformlar.join(',')] : []), ...(canli ? ['--canli'] : []), ...(json ? ['--json'] : [])];
}

function yedekAl({ kok, yollar, damga }) {
  const dizin = path.join(kok, 'yedek', 'cli-' + damga + '-' + process.pid);
  const tekil = [...new Set(yollar.filter(Boolean).map((y) => path.resolve(y)))];
  const kayitlar = [];
  let yedekli = 0;
  for (let i = 0; i < tekil.length; i++) {
    const yol = tekil[i];
    let dosyaMi = false;
    try { dosyaMi = fs.lstatSync(yol).isFile(); } catch { /* yok veya dizin */ }
    if (dosyaMi) {
      fs.mkdirSync(path.join(dizin, 'dosyalar'), { recursive: true });
      const yedek = String(i);
      fs.copyFileSync(yol, path.join(dizin, 'dosyalar', yedek));
      kayitlar.push({ yol, vardi: true, yedek });
      yedekli++;
    } else {
      kayitlar.push({ yol, vardi: false });
    }
  }
  if (yedekli) fs.writeFileSync(path.join(dizin, 'kayit.json'), JSON.stringify({ damga, kayitlar }, null, 2) + '\n', 'utf8');
  const geriYukle = () => {
    const hatalar = [];
    for (const kayit of kayitlar) {
      try {
        if (kayit.vardi) {
          fs.mkdirSync(path.dirname(kayit.yol), { recursive: true });
          fs.copyFileSync(path.join(dizin, 'dosyalar', kayit.yedek), kayit.yol);
        } else if (fs.existsSync(kayit.yol)) {
          fs.rmSync(kayit.yol, { force: true });
        }
      } catch (hata) {
        hatalar.push(kayit.yol + ': ' + (hata instanceof Error ? hata.message : String(hata)));
      }
    }
    return hatalar;
  };
  return { dizin: yedekli ? dizin : '', kayitlar, yedekli, geriYukle };
}

function hedefYollari({ depo, kok, ev, platformlar, proje }) {
  const yollar = runtimeDosyalariKok(depo, kok).map((oge) => oge.hedef);
  const durum = runtimeDurumu({ depo, kok });
  for (const goreli of durum.silinecek) yollar.push(path.join(kok, ...goreli.split('/')));
  yollar.push(manifestYolu(kok), path.join(kok, 'kurulum.json'), path.join(kok, 'surum.txt'));
  for (const platform of platformlar) {
    const yollarPlatform = PLATFORM_YOLLARI[platform];
    for (const parca of [yollarPlatform.yapilandirma, yollarPlatform.kural, yollarPlatform.kancalar, yollarPlatform.ekKural].filter(Boolean)) {
      yollar.push(path.join(ev, ...parca));
    }
  }
  if (proje) yollar.push(path.join(proje, '.serena', 'project.yml'));
  for (const ad of Object.keys(UYARLANAN_BECERILER)) yollar.push(path.join(ev, '.agents', 'skills', ad, 'SKILL.md'));
  return yollar;
}

function runtimeRapor(durum) {
  return {
    eklenen: durum.eklenecek.length,
    guncellenen: durum.guncellenecek.length,
    ayni: durum.ayni.length,
    silinecek: durum.silinecek.length
  };
}

export function syncCalistir(secenek = {}) {
  const ev = path.resolve(secenek.ev || os.homedir());
  const varsayilan = varsayilanlar(ev);
  const kok = path.resolve(secenek.kok || varsayilan.kok);
  const depo = path.resolve(secenek.depo || varsayilan.depo);
  const kuruCalisma = secenek.kuruCalisma === true;
  const platformlar = platformlarCoz({ platform: secenek.platform, ev, kok });
  const kaynak = kaynakHazirla({ depo, tag: secenek.tag || '', guncelle: secenek.guncelle !== false });
  const proje = projeCoz(secenek.proje);
  const durum = runtimeDurumu({ depo, kok });
  if (kuruCalisma) {
    const ajan = ajanYazCalistir({ depo, kip: 'plan', platformlar, ev, kok, tag: kaynak.tag });
    const serena = serenaCalistir({ depo, proje, kuruCalisma: true });
    const beceri = beceriCalistir({ depo, ev, kuruCalisma: true });
    return {
      kuruCalisma: true, ev, kok, depo, tag: kaynak.tag, commit: kaynak.commit, platformlar, proje,
      runtime: runtimeRapor(durum), ajanYaz: { kod: ajan.kod, degisiklik: !/değişiklik yok/i.test(ajan.cikti) }, serena, beceri
    };
  }
  const yedek = yedekAl({ kok, yollar: hedefYollari({ depo, kok, ev, platformlar, proje }), damga: damgaUret() });
  try {
    const runtime = runtimeUygula({ depo, kok, surum: kaynak.tag });
    const ajan = ajanYazCalistir({ depo, kip: 'uygula', platformlar, ev, kok, tag: kaynak.tag });
    const serena = serenaCalistir({ depo, proje });
    const beceri = beceriCalistir({ depo, ev });
    fs.mkdirSync(kok, { recursive: true });
    fs.writeFileSync(path.join(kok, 'surum.txt'), kaynak.tag + '\n', 'utf8');
    const dogrula = calistirNode(path.join(depo, 'araclar', 'dogrula.mjs'), dogrulaArgs({ platformlar, json: true }), { cwd: depo, env: dogrulaEnv(ev) });
    if (dogrula.kod !== 0) throw new Error('dogrula başarısız: ' + hataOzeti(dogrula));
    return {
      kuruCalisma: false, ev, kok, depo, tag: kaynak.tag, commit: kaynak.commit, platformlar, proje,
      runtime: { eklenen: runtime.eklenen, guncellenen: runtime.guncellenen, ayni: runtime.ayni, silinen: runtime.silinen },
      ajanYaz: { kod: ajan.kod }, serena, beceri, dogrulaKod: dogrula.kod, yedek: yedek.dizin
    };
  } catch (hata) {
    const geri = yedek.geriYukle();
    const ek = geri.length ? '; geri yükleme uyarıları: ' + geri.join('; ') : '';
    const yedekNotu = yedek.dizin ? '; yedek: ' + yedek.dizin : '';
    throw new Error((hata instanceof Error ? hata.message : String(hata)) + ek + yedekNotu);
  }
}

export function statusCalistir(secenek = {}) {
  const ev = path.resolve(secenek.ev || os.homedir());
  const varsayilan = varsayilanlar(ev);
  const kok = path.resolve(secenek.kok || varsayilan.kok);
  const depo = path.resolve(secenek.depo || varsayilan.depo);
  const bilgi = depoBilgisi({ depo });
  const platformlar = platformlarCoz({ platform: secenek.platform, ev, kok });
  const proje = projeCoz(secenek.proje);
  const durum = runtimeDurumu({ depo, kok });
  let ajanYaz;
  try {
    const ajan = ajanYazCalistir({ depo, kip: 'plan', platformlar, ev, kok, tag: bilgi.tag });
    ajanYaz = { kod: ajan.kod, degisiklik: !/değişiklik yok/i.test(ajan.cikti) };
  } catch (hata) {
    ajanYaz = { kod: 1, hata: hata instanceof Error ? hata.message : String(hata) };
  }
  let serena = null;
  try { serena = serenaCalistir({ depo, proje, kuruCalisma: true }); } catch (hata) { serena = { hata: hata instanceof Error ? hata.message : String(hata) }; }
  let beceri;
  try { beceri = beceriCalistir({ depo, ev, kip: 'denetle' }); } catch (hata) { beceri = { hata: hata instanceof Error ? hata.message : String(hata) }; }
  const surumYolu = path.join(kok, 'surum.txt');
  const surum = fs.existsSync(surumYolu) ? fs.readFileSync(surumYolu, 'utf8').trim() : '';
  return {
    ev, kok, depo, ...bilgi, platformlar, proje, surum,
    runtime: { ...runtimeRapor(durum), eklenecek: durum.eklenecek.length, guncellenecek: durum.guncellenecek.length },
    ajanYaz, serena, beceri
  };
}

export function doctorCalistir(secenek = {}) {
  const ev = path.resolve(secenek.ev || os.homedir());
  const varsayilan = varsayilanlar(ev);
  const kok = path.resolve(secenek.kok || varsayilan.kok);
  const depo = path.resolve(secenek.depo || varsayilan.depo);
  const platformlar = secenek.platform ? platformlarCoz({ platform: secenek.platform, ev, kok }) : [];
  const sonuc = calistirNode(path.join(depo, 'araclar', 'dogrula.mjs'), dogrulaArgs({ platformlar, canli: secenek.canli === true, json: secenek.json === true }), { cwd: depo, env: dogrulaEnv(ev) });
  return sonuc;
}

export function initCalistir(secenek = {}) {
  const ev = path.resolve(secenek.ev || os.homedir());
  const varsayilan = varsayilanlar(ev);
  const kok = path.resolve(secenek.kok || varsayilan.kok);
  const depo = path.resolve(secenek.depo || varsayilan.depo);
  const klon = klonla({ kaynak: secenek.kaynak || VARSAYILAN_KAYNAK, depo, tag: secenek.tag || '' });
  const shim = secenek.shimKur === false ? null : shimKur({ depo: klon.depo });
  const senkron = syncCalistir({ depo: klon.depo, tag: klon.tag, guncelle: false, ev, kok, platform: secenek.platform, proje: secenek.proje });
  return { ...senkron, depo: klon.depo, tag: klon.tag, commit: klon.commit, shim };
}

function insanRapor(komut, sonuc) {
  if (komut === 'doctor') return (sonuc.cikti + (sonuc.hata ? '\n' + sonuc.hata : '')).trim();
  const satirlar = [];
  if (komut === 'status') {
    satirlar.push('agents-tr durum — ' + sonuc.depo + ' — etiket: ' + (sonuc.tag || '(yok)') + ' — ' + (sonuc.temiz ? 'temiz' : 'KİRLİ'));
  } else {
    satirlar.push('agents-tr ' + komut + ' — ' + sonuc.tag + ' (' + sonuc.commit.slice(0, 12) + ')');
  }
  if (sonuc.runtime) satirlar.push('Runtime: +' + sonuc.runtime.eklenen + ' ~' + sonuc.runtime.guncellenen + ' =' + (sonuc.runtime.silinecek ?? sonuc.runtime.silinen ?? 0) + ' atlandı/işlendi (' + sonuc.runtime.ayni + ' aynı)');
  if (sonuc.ajanYaz) satirlar.push('ajan-yaz: ' + (sonuc.ajanYaz.kod === 0 ? 'tamam' : 'HATA') + (sonuc.ajanYaz.hata ? ' — ' + sonuc.ajanYaz.hata : ''));
  if (sonuc.serena) satirlar.push('serena-proje: ' + (sonuc.serena.hata ? 'HATA — ' + sonuc.serena.hata : (sonuc.serena.degisti ? 'güncellendi' : 'değişiklik yok')));
  if (sonuc.beceri) satirlar.push('beceri-uyarla: ' + (sonuc.beceri.hata ? 'HATA — ' + sonuc.beceri.hata : 'tamam'));
  if (sonuc.yedek) satirlar.push('Yedek: ' + sonuc.yedek);
  if (sonuc.shim) satirlar.push('Komut: agents-tr (' + sonuc.shim.depo + ')');
  return satirlar.join('\n');
}

function ana() {
  let degerler;
  let konumlar;
  try {
    const cozum = parseArgs({
      allowPositionals: true,
      options: {
        depo: { type: 'string' },
        kaynak: { type: 'string' },
        tag: { type: 'string' },
        ev: { type: 'string' },
        kok: { type: 'string' },
        platform: { type: 'string' },
        proje: { type: 'string' },
        check: { type: 'boolean' },
        'kuru-calisma': { type: 'boolean' },
        json: { type: 'boolean' },
        maskesiz: { type: 'boolean' },
        'shim-yok': { type: 'boolean' },
        canli: { type: 'boolean' },
        yardim: { type: 'boolean' },
        help: { type: 'boolean' }
      }
    });
    degerler = cozum.values;
    konumlar = cozum.positionals;
  } catch (hata) {
    console.error('Kullanım hatası: ' + hata.message + '\n' + KULLANIM);
    process.exit(2);
  }
  const komut = konumlar[0];
  if (degerler.yardim || degerler.help) {
    console.log(KULLANIM);
    return;
  }
  if (!komut) {
    console.log(KULLANIM);
    process.exitCode = 2;
    return;
  }
  const ev = degerler.ev ? path.resolve(degerler.ev) : os.homedir();
  const varsayilan = varsayilanlar(ev);
  const depo = degerler.depo ? path.resolve(degerler.depo) : varsayilan.depo;
  const kok = degerler.kok ? path.resolve(degerler.kok) : varsayilan.kok;
  const maskesiz = degerler.maskesiz === true;
  try {
    let sonuc;
    if (komut === 'sync') {
      sonuc = syncCalistir({ depo, ev, kok, tag: degerler.tag || '', platform: degerler.platform, proje: degerler.proje, kuruCalisma: degerler.check === true || degerler['kuru-calisma'] === true });
    } else if (komut === 'status') {
      sonuc = statusCalistir({ depo, ev, kok, platform: degerler.platform, proje: degerler.proje });
    } else if (komut === 'doctor') {
      sonuc = doctorCalistir({ depo, ev, platform: degerler.platform, canli: degerler.canli === true, json: degerler.json === true });
    } else if (komut === 'init') {
      sonuc = initCalistir({ depo, kaynak: degerler.kaynak, tag: degerler.tag || '', ev, kok, platform: degerler.platform, proje: degerler.proje, shimKur: degerler['shim-yok'] !== true });
    } else {
      console.error('Bilinmeyen komut: ' + komut + '\n' + KULLANIM);
      process.exit(2);
    }
    if (degerler.json) process.stdout.write(maskele(JSON.stringify(sonuc, null, 2), ev, maskesiz) + '\n');
    else process.stdout.write(maskele(insanRapor(komut, sonuc), ev, maskesiz) + '\n');
    if (komut === 'doctor') process.exitCode = sonuc.kod;
  } catch (hata) {
    console.error('Hata: ' + maskele(hata instanceof Error ? hata.message : String(hata), ev, maskesiz));
    process.exitCode = 1;
  }
}

function anaBetikMi() {
  try {
    return fs.realpathSync(path.resolve(process.argv[1])).toLowerCase() === fs.realpathSync(fileURLToPath(import.meta.url)).toLowerCase();
  } catch {
    return false;
  }
}

if (process.argv[1] && anaBetikMi()) ana();
