#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { OPSIYONEL_SUNUCULAR, PLATFORM_ADLARI, PLATFORM_YOLLARI } from './mcp-tarifleri.mjs';
import { UYARLANAN_BECERILER } from './beceri-uyarla.mjs';
import { manifestYolu, runtimeDosyalariKok, runtimeDurumu, runtimeUygula } from './cli-kopya.mjs';
import { VARSAYILAN_KAYNAK, depoBilgisi, etiketGecerliMi, kaynakHazirla, klonla, shimKur } from './cli-depo.mjs';
import { DURUM_ADI, durumOku, gereksinimDenetle, kurulumCalistir, manifestOku } from './kurulum.mjs';
import { KULLANIM as PROJE_KULLANIM, projeCalistir, projeRaporMetni } from './cli-proje.mjs';
import { geriBildirCalistir } from './geri-bildir.mjs';

const KULLANIM = [
  'Kullanım: agents-tr <init|sync|runtime|status|doctor|proje|geri-bildir> [seçenekler]',
  '  init    [--tag <etiket>] --platform a,b --proje <dizin> [--opsiyoneller hepsi|hic|ad,ad] [--chrome-uygulama <yol>] [--chrome-kisisel <yol>] [--chrome-kisayol baslat|masaustu|yok] [--check] [--kullanici-onayi]',
  '  sync    --platform a,b --tag <etiket> --proje <dizin> [--opsiyoneller ...|--opsiyoneller-ekle ad,ad] [--arac-yok] [--check] [--kullanici-onayi] [--json]',
  '  runtime --tag <vYYYYMMDDHHMM> [--kok <dizin>] [--check]',
  '  status  [--platform a,b] [--proje <dizin>] [--json]',
  '  doctor  --platform a,b [--canli] [--json]',
  PROJE_KULLANIM,
  '  geri-bildir --konu <başlık> [--ozet <metin>|--ozet-dosya <yol>] [dosya...] [--onay] [--hazirla] [--sunucu <url>] [--json]',
  '           sınır: 64 KB gönderim, 50 dosya, 10 MB yerel girdi, başlık 200, özet 20.000; rapor herkese açıktır, gizli/kişisel veri içermemeli; özet: belirti; beklenen; tekrar; etki',
  '  ortak: --depo <dizin> --kaynak <url|dizin> --ev <dizin> --kok <dizin> --maskesiz --shim-yok --etkilesimsiz --kullanici-onayi --lisans-onayi'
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

function mcpOpsiyonelleri(secim) {
  if (!Array.isArray(secim)) return undefined;
  const secili = secim.filter((id) => OPSIYONEL_SUNUCULAR.includes(id));
  return secili.length ? secili.join(',') : 'hic';
}

function nodeBasarili(depo, betik, args, etiket) {
  const sonuc = calistirNode(path.join(depo, 'araclar', betik), args, { cwd: depo });
  if (sonuc.kod !== 0) throw new Error(etiket + ' başarısız: ' + hataOzeti(sonuc));
  return sonuc;
}

function jsonCagir({ depo, betik, args, etiket, zorunlu = true }) {
  const sonuc = zorunlu ? nodeBasarili(depo, betik, args, etiket) : calistirNode(path.join(depo, 'araclar', betik), args, { cwd: depo });
  try { return JSON.parse(sonuc.cikti); } catch { return { kod: sonuc.kod, cikti: sonuc.cikti }; }
}

function ajanYazCalistir({ depo, kip, platformlar, ev, kok, tag, opsiyoneller, kullaniciOnayi = false }) {
  const args = [kip, '--platform', platformlar.join(','), '--ev', ev, '--kok', kok, '--depo', depo, ...(tag ? ['--surum', tag] : []), ...(opsiyoneller ? ['--opsiyoneller', opsiyoneller] : []), ...(kullaniciOnayi ? ['--kullanici-onayi'] : [])];
  const sonuc = nodeBasarili(depo, 'ajan-yaz.mjs', args, 'ajan-yaz ' + kip);
  return { kod: sonuc.kod, cikti: sonuc.cikti };
}

function serenaCalistir({ depo, proje, kuruCalisma = false }) {
  if (!proje) return null;
  const args = ['--proje', proje, ...(kuruCalisma ? ['--kuru-calisma'] : []), '--json'];
  return jsonCagir({ depo, betik: 'serena-proje.mjs', args, etiket: 'serena-proje' });
}

function beceriCalistir({ depo, ev, kip = 'uygula', kuruCalisma = false }) {
  const args = ['--kok', path.join(ev, '.agents', 'skills'), ...(kip === 'denetle' ? ['--denetle'] : []), ...(kuruCalisma ? ['--kuru-calisma'] : []), '--json'];
  return jsonCagir({ depo, betik: 'beceri-uyarla.mjs', args, etiket: 'beceri-uyarla', zorunlu: kip !== 'denetle' });
}

function dogrulaEnv(ev) {
  return { ...process.env, HOME: ev, USERPROFILE: ev };
}

function dogrulaArgs({ platformlar = [], canli = false, json = false } = {}) {
  return ['--cevre', ...(platformlar.length ? ['--platform', platformlar.join(',')] : []), ...(canli ? ['--canli'] : []), ...(json ? ['--json'] : [])];
}

// Yalnız ENOENT "kök yok" sayılır; başka bir okuma hatası geri alma anlık görüntüsü alınırken patlar ki geri alma yanlışlıkla tüm becerileri silmesin.
function beceriDizinleri(beceriKok) {
  if (!beceriKok) return [];
  try {
    return fs.readdirSync(beceriKok);
  } catch (hata) {
    if (hata.code === 'ENOENT') return [];
    throw hata;
  }
}

// Anlık görüntüde olmayan beceri dizinleri kurulumun yarattığıdır; geri alma onları köküyle kaldırır.
function yeniBeceriDizinleriniKaldir(beceriKok, oncekiBeceriler, hatalar) {
  for (const ad of beceriDizinleri(beceriKok).filter((oge) => !oncekiBeceriler.includes(oge))) {
    try {
      fs.rmSync(path.join(beceriKok, ad), { recursive: true, force: true });
    } catch (hata) {
      hatalar.push(path.join(beceriKok, ad) + ': ' + (hata instanceof Error ? hata.message : String(hata)));
    }
  }
}

// Disk üzerinde kalıcı yedek bırakmadan geri alma için dosya içeriklerini bellek içinde tutar.
function geriAlmaAnlikGoruntusuAl({ yollar, beceriKok = '' }) {
  const oncekiBeceriler = beceriDizinleri(beceriKok);
  const tekil = [...new Set(yollar.filter(Boolean).map((y) => path.resolve(y)))];
  const kayitlar = [];
  for (const yol of tekil) {
    let vardi = false;
    let icerik = null;
    try {
      if (fs.lstatSync(yol).isFile()) {
        icerik = fs.readFileSync(yol);
        vardi = true;
      }
    } catch (hata) {
      if (hata.code !== 'ENOENT') throw hata;
    }
    kayitlar.push({ yol, vardi, icerik });
  }
  const geriYukle = () => {
    const hatalar = [];
    for (const kayit of kayitlar) {
      try {
        if (kayit.vardi) {
          fs.mkdirSync(path.dirname(kayit.yol), { recursive: true });
          fs.writeFileSync(kayit.yol, kayit.icerik);
        } else if (fs.existsSync(kayit.yol)) {
          fs.rmSync(kayit.yol, { force: true });
        }
      } catch (hata) {
        hatalar.push(kayit.yol + ': ' + (hata instanceof Error ? hata.message : String(hata)));
      }
    }
    yeniBeceriDizinleriniKaldir(beceriKok, oncekiBeceriler, hatalar);
    return hatalar;
  };
  return { kayitlar, geriYukle };
}

function eskiYedekleriTemizle({ kok, yollar, proje }) {
  const hatalar = [];
  const sil = (yol, secenek) => {
    try {
      if (fs.existsSync(yol)) fs.rmSync(yol, secenek);
    } catch (hata) {
      hatalar.push(yol + ': ' + (hata instanceof Error ? hata.message : String(hata)));
    }
  };
  sil(path.join(kok, 'yedek'), { recursive: true, force: true });
  const dizinler = new Map();
  const ekle = (yol) => {
    const dizin = path.dirname(yol);
    if (!dizinler.has(dizin)) dizinler.set(dizin, new Set());
    dizinler.get(dizin).add(path.basename(yol) + '.yedek-');
  };
  for (const yol of yollar.filter(Boolean)) ekle(yol);
  if (proje) ekle(path.join(proje, '.serena', 'project.yml'));
  for (const [dizin, onekler] of dizinler) {
    let adlar = [];
    try { adlar = fs.readdirSync(dizin); } catch { continue; }
    for (const ad of adlar) {
      if ([...onekler].some((onek) => ad.startsWith(onek))) sil(path.join(dizin, ad), { force: true });
    }
  }
  return hatalar;
}

function hedefYollari({ depo, kok, ev, platformlar, proje }) {
  const yollar = runtimeDosyalariKok(depo, kok).map((oge) => oge.hedef);
  const durum = runtimeDurumu({ depo, kok });
  for (const goreli of durum.silinecek) yollar.push(path.join(kok, ...goreli.split('/')));
  yollar.push(manifestYolu(kok), path.join(kok, 'kurulum.json'), path.join(kok, 'surum.txt'), path.join(kok, DURUM_ADI), path.join(ev, '.agents', 'tarayici.json'));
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

function chromeSecenekleri(degerler) {
  return {
    uygulama: degerler['chrome-uygulama'] || '',
    kisisel: degerler['chrome-kisisel'] || '',
    kisayol: degerler['chrome-kisayol'] || ''
  };
}

function kurulumHazirla({ depo, platformlar, ev, manifestYolu: mYolu }) {
  const manifest = manifestOku(mYolu || path.join(depo, 'araclar', 'kurulum-manifesti.json'));
  const hatalar = gereksinimDenetle({ manifest, platformlar, env: process.env, ev });
  if (hatalar.length) throw new Error('Kurulum gereksinimleri eksik: ' + hatalar.join('; '));
  return manifest;
}

function syncOrtami(secenek) {
  const ev = path.resolve(secenek.ev || os.homedir());
  const varsayilan = varsayilanlar(ev);
  const kok = path.resolve(secenek.kok || varsayilan.kok);
  const depo = path.resolve(secenek.depo || varsayilan.depo);
  const platformlar = platformlarCoz({ platform: secenek.platform, ev, kok });
  const kaynak = kaynakHazirla({ depo, tag: secenek.tag || '', guncelle: secenek.guncelle !== false });
  const proje = projeCoz(secenek.proje);
  const durum = runtimeDurumu({ depo, kok });
  const paketYapilabilir = secenek.aracYok !== true && fs.existsSync(path.join(depo, 'araclar', 'kurulum-manifesti.json'));
  const kurulumOrtak = { depo, ev, kok, platformlar, opsiyoneller: secenek.opsiyoneller, opsiyonellerEkle: secenek.opsiyonellerEkle, chrome: secenek.chrome || {}, sor: secenek.sor, tespit: secenek.tespit === true };
  return { ev, kok, depo, kuruCalisma: secenek.kuruCalisma === true, kullaniciOnayi: secenek.kullaniciOnayi === true, platformlar, kaynak, proje, durum, paketYapilabilir, kurulumOrtak };
}

async function syncKurulumCalistir(ortam, secenek, kuruCalisma) {
  if (!ortam.paketYapilabilir) return null;
  kurulumHazirla({ depo: ortam.depo, platformlar: ortam.platformlar, ev: ortam.ev, manifestYolu: secenek.manifestYolu });
  return kurulumCalistir({ ...ortam.kurulumOrtak, kuruCalisma });
}

async function syncPlanla(ortam, secenek) {
  const kurulum = await syncKurulumCalistir(ortam, secenek, true);
  const ajan = ajanYazCalistir({ depo: ortam.depo, kip: 'plan', platformlar: ortam.platformlar, ev: ortam.ev, kok: ortam.kok, tag: ortam.kaynak.tag, opsiyoneller: mcpOpsiyonelleri(kurulum ? kurulum.opsiyoneller : undefined), kullaniciOnayi: ortam.kullaniciOnayi });
  const serena = serenaCalistir({ depo: ortam.depo, proje: ortam.proje, kuruCalisma: true });
  const beceri = beceriCalistir({ depo: ortam.depo, ev: ortam.ev, kuruCalisma: true });
  return {
    kuruCalisma: true, ev: ortam.ev, kok: ortam.kok, depo: ortam.depo, tag: ortam.kaynak.tag, commit: ortam.kaynak.commit, platformlar: ortam.platformlar, proje: ortam.proje,
    runtime: runtimeRapor(ortam.durum), ajanYaz: { kod: ajan.kod, degisiklik: !/değişiklik yok/i.test(ajan.cikti) }, serena, beceri, ...(kurulum ? { kurulum } : {})
  };
}

async function syncUygula(ortam, secenek) {
  const hedefler = hedefYollari({ depo: ortam.depo, kok: ortam.kok, ev: ortam.ev, platformlar: ortam.platformlar, proje: ortam.proje });
  const geriAlma = geriAlmaAnlikGoruntusuAl({ yollar: hedefler, beceriKok: path.join(ortam.ev, '.agents', 'skills') });
  try {
    const kurulum = await syncKurulumCalistir(ortam, secenek, false);
    if (kurulum && kurulum.kritikHatalar && kurulum.kritikHatalar.length) {
      throw new Error('Kurulum hataları: ' + kurulum.kritikHatalar.map((h) => h.id + ': ' + h.hata).join('; '));
    }
    const runtime = runtimeUygula({ depo: ortam.depo, kok: ortam.kok, surum: ortam.kaynak.tag });
    const ajan = ajanYazCalistir({ depo: ortam.depo, kip: 'uygula', platformlar: ortam.platformlar, ev: ortam.ev, kok: ortam.kok, tag: ortam.kaynak.tag, opsiyoneller: mcpOpsiyonelleri(kurulum ? kurulum.durum.opsiyoneller : undefined), kullaniciOnayi: ortam.kullaniciOnayi });
    const serena = serenaCalistir({ depo: ortam.depo, proje: ortam.proje });
    const beceri = beceriCalistir({ depo: ortam.depo, ev: ortam.ev });
    fs.mkdirSync(ortam.kok, { recursive: true });
    fs.writeFileSync(path.join(ortam.kok, 'surum.txt'), ortam.kaynak.tag + '\n', 'utf8');
    const dogrula = calistirNode(path.join(ortam.depo, 'araclar', 'dogrula.mjs'), dogrulaArgs({ platformlar: ortam.platformlar, json: true }), { cwd: ortam.depo, env: dogrulaEnv(ortam.ev) });
    if (dogrula.kod !== 0) throw new Error('dogrula başarısız: ' + hataOzeti(dogrula));
    const temizlikUyarilari = eskiYedekleriTemizle({ kok: ortam.kok, yollar: hedefler, proje: ortam.proje });
    return {
      kuruCalisma: false, ev: ortam.ev, kok: ortam.kok, depo: ortam.depo, tag: ortam.kaynak.tag, commit: ortam.kaynak.commit, platformlar: ortam.platformlar, proje: ortam.proje,
      runtime: { eklenen: runtime.eklenen, guncellenen: runtime.guncellenen, ayni: runtime.ayni, silinen: runtime.silinen },
      ajanYaz: { kod: ajan.kod }, serena, beceri, dogrulaKod: dogrula.kod, ...(temizlikUyarilari.length ? { temizlikUyarilari } : {}), ...(kurulum ? { kurulum } : {})
    };
  } catch (hata) {
    const geri = geriAlma.geriYukle();
    const ek = geri.length ? '; geri yükleme uyarıları: ' + geri.join('; ') : '';
    throw new Error((hata instanceof Error ? hata.message : String(hata)) + ek);
  }
}

export async function syncCalistir(secenek = {}) {
  const ortam = syncOrtami(secenek);
  return ortam.kuruCalisma ? syncPlanla(ortam, secenek) : syncUygula(ortam, secenek);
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
  const kurulumDurum = durumOku(kok);
  let ajanYaz;
  try {
    const ajan = ajanYazCalistir({ depo, kip: 'plan', platformlar, ev, kok, tag: bilgi.tag, opsiyoneller: mcpOpsiyonelleri(kurulumDurum.opsiyoneller) });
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
    ajanYaz, serena, beceri,
    kurulum: { opsiyoneller: kurulumDurum.opsiyoneller, bilesenSayisi: Object.keys(kurulumDurum.bilesenler).length, tarayici: kurulumDurum.tarayici ? kurulumDurum.tarayici.durum : '' }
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

export async function initCalistir(secenek = {}) {
  const ev = path.resolve(secenek.ev || os.homedir());
  const varsayilan = varsayilanlar(ev);
  const kok = path.resolve(secenek.kok || varsayilan.kok);
  const depo = path.resolve(secenek.depo || varsayilan.depo);
  const kuruCalisma = secenek.kuruCalisma === true;
  if (kuruCalisma) {
    const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'agents-tr-init-'));
    try {
      const klon = klonla({ kaynak: secenek.kaynak || VARSAYILAN_KAYNAK, depo: gecici, tag: secenek.tag || '' });
      const senkron = await syncCalistir({
        depo: klon.depo, tag: klon.tag, guncelle: false, ev, kok, platform: secenek.platform, proje: secenek.proje,
        opsiyoneller: secenek.opsiyoneller, chrome: secenek.chrome, sor: secenek.sor, tespit: false, aracYok: secenek.aracYok,
        kuruCalisma: true, kullaniciOnayi: secenek.kullaniciOnayi === true
      });
      return { ...senkron, depo, tag: klon.tag, commit: klon.commit, shim: null };
    } finally {
      fs.rmSync(gecici, { recursive: true, force: true });
    }
  }
  const klon = klonla({ kaynak: secenek.kaynak || VARSAYILAN_KAYNAK, depo, tag: secenek.tag || '' });
  const shim = secenek.shimKur === false ? null : shimKur({ depo: klon.depo });
  const senkron = await syncCalistir({
    depo: klon.depo, tag: klon.tag, guncelle: false, ev, kok, platform: secenek.platform, proje: secenek.proje,
    opsiyoneller: secenek.opsiyoneller, chrome: secenek.chrome, sor: secenek.sor, tespit: false, aracYok: secenek.aracYok,
    kullaniciOnayi: secenek.kullaniciOnayi === true
  });
  return { ...senkron, depo: klon.depo, tag: klon.tag, commit: klon.commit, shim };
}

export function runtimeCalistir(secenek = {}) {
  const ev = path.resolve(secenek.ev || os.homedir());
  const varsayilan = varsayilanlar(ev);
  const kok = path.resolve(secenek.kok || varsayilan.kok);
  const kaynak = secenek.depo ? path.resolve(secenek.depo) : path.dirname(path.dirname(fs.realpathSync(fileURLToPath(import.meta.url))));
  let tag = String(secenek.surum || '').trim();
  if (!etiketGecerliMi(tag)) {
    const git = spawnSync('git', ['describe', '--tags', '--exact-match', 'HEAD'], { cwd: kaynak, encoding: 'utf8' });
    if (git.status === 0 && etiketGecerliMi((git.stdout || '').trim())) tag = git.stdout.trim();
  }
  if (!etiketGecerliMi(tag)) {
    try {
      const eslesme = fs.readFileSync(path.join(kaynak, 'README.md'), 'utf8').match(/^version:\s*"?(v\d{12})"?\s*$/m);
      if (eslesme) tag = eslesme[1];
    } catch { /* README yoksa etiket zorunlu */ }
  }
  if (!etiketGecerliMi(tag)) throw new Error('Sürüm etiketi belirlenemedi; --tag vYYYYMMDDHHMM verin');
  const durum = runtimeDurumu({ depo: kaynak, kok });
  if (secenek.kuruCalisma === true) return { kuruCalisma: true, kaynak, kok, tag, runtime: runtimeRapor(durum) };
  const sonuc = runtimeUygula({ depo: kaynak, kok, surum: tag });
  fs.mkdirSync(kok, { recursive: true });
  fs.writeFileSync(path.join(kok, 'surum.txt'), tag + '\n', 'utf8');
  return { kuruCalisma: false, kaynak, kok, tag, runtime: { eklenen: sonuc.eklenen, guncellenen: sonuc.guncellenen, ayni: sonuc.ayni, silinen: sonuc.silinen } };
}

function durumKurulumSatirlari(k) {
  const opsiyoneller = (k.opsiyoneller || []).join(', ') || 'hic';
  const satirlar = ['Kurulum: ' + k.bilesenSayisi + ' kayıtlı bileşen — opsiyonel: ' + opsiyoneller];
  if (typeof k.tarayici === 'string' && k.tarayici) satirlar.push('Tarayıcı: ' + k.tarayici);
  return satirlar;
}

function kurulumUyariSatirlari(plan) {
  const satirlar = [];
  for (const b of (plan && plan.bilesenler) || []) {
    if (b.yayin && b.yayin.etiketsiz) {
      satirlar.push('Uyarı: ' + b.id + ' — kaynak depoda yayınlanmamış geliştirme commit var (baş ' + String(b.yayin.basCommit || '').slice(0, 12) + ', son etiket ' + b.yayin.etiket + '); bu oturum kaynak depoya yazmaz, o deponun kendi yayın akışı tamamlanmalı.');
    }
  }
  return satirlar;
}

function planKurulumSatirlari(k) {
  const opsiyoneller = (k.opsiyoneller || []).join(', ') || 'hic';
  const satirlar = ['Kurulum planı: kur ' + k.ozet.kur + ', güncelle ' + k.ozet.guncelle + ', aynı ' + k.ozet.ayni + ', atla ' + k.ozet.atla + ', hata ' + k.ozet.hata + ' — opsiyonel: ' + opsiyoneller];
  for (const b of k.bilesenler.filter((x) => x.durum === 'hata')) satirlar.push('Kurulum hatası: ' + b.id + ' — ' + b.hata);
  satirlar.push(...kurulumUyariSatirlari(k));
  return satirlar;
}

function kurulumRaporSatirlari(k) {
  if (k.bilesenSayisi !== undefined) return durumKurulumSatirlari(k);
  const plan = k.plan || k;
  const satirlar = k.ozet ? planKurulumSatirlari(k) : [];
  if (!k.ozet) {
    const uygulanan = (k.uygulanan || []).filter((u) => u.islem !== 'ayni').length;
    const hatalar = k.hatalar || [];
    satirlar.push('Kurulum: ' + uygulanan + ' satır işlendi, ' + hatalar.length + ' hata — opsiyonel: ' + (((k.durum || {}).opsiyoneller || []).join(', ') || 'hic'));
    for (const h of hatalar.slice(0, 8)) satirlar.push('Kurulum hatası: ' + h.id + ' — ' + h.hata);
    satirlar.push(...kurulumUyariSatirlari(plan));
    const kaldirilan = [...new Set((k.uygulanan || []).flatMap((u) => (Array.isArray(u.kaldirilan) ? u.kaldirilan : [])))];
    if (kaldirilan.length) satirlar.push('Temizlenen beceriler: ' + kaldirilan.join(', '));
  }
  if (k.tarayici && k.tarayici.durum) satirlar.push('Tarayıcı: ' + k.tarayici.durum + (k.tarayici.neden ? ' — ' + k.tarayici.neden : ''));
  return satirlar;
}

function insanRapor(komut, sonuc) {
  if (komut === 'doctor') return (sonuc.cikti + (sonuc.hata ? '\n' + sonuc.hata : '')).trim();
  if (komut === 'proje') return projeRaporMetni(sonuc);
  if (komut === 'geri-bildir') return sonuc.metin;
  const satirlar = [];
  if (komut === 'status') satirlar.push('agents-tr durum — ' + sonuc.depo + ' — etiket: ' + (sonuc.tag || '(yok)') + ' — ' + (sonuc.temiz ? 'temiz' : 'KİRLİ'));
  else if (komut === 'runtime') satirlar.push('agents-tr runtime — ' + sonuc.tag + ' — ' + sonuc.kaynak);
  else satirlar.push('agents-tr ' + komut + ' — ' + sonuc.tag + ' (' + (sonuc.commit || '').slice(0, 12) + ')');
  if (sonuc.runtime) satirlar.push('Runtime: +' + sonuc.runtime.eklenen + ' ~' + sonuc.runtime.guncellenen + ' =' + (sonuc.runtime.silinecek ?? sonuc.runtime.silinen ?? 0) + ' atlandı/işlendi (' + sonuc.runtime.ayni + ' aynı)');
  if (sonuc.kurulum) satirlar.push(...kurulumRaporSatirlari(sonuc.kurulum));
  if (sonuc.ajanYaz) satirlar.push('ajan-yaz: ' + (sonuc.ajanYaz.kod === 0 ? 'tamam' : 'HATA') + (sonuc.ajanYaz.hata ? ' — ' + sonuc.ajanYaz.hata : ''));
  if (sonuc.serena) satirlar.push('serena-proje: ' + (sonuc.serena.hata ? 'HATA — ' + sonuc.serena.hata : (sonuc.serena.degisti ? 'güncellendi' : 'değişiklik yok')));
  if (sonuc.beceri) satirlar.push('beceri-uyarla: ' + (sonuc.beceri.hata ? 'HATA — ' + sonuc.beceri.hata : 'tamam'));
  for (const uyari of sonuc.temizlikUyarilari || []) satirlar.push('Uyarı: ' + uyari);
  if (sonuc.shim) satirlar.push('Komut: agents-tr (' + sonuc.shim.depo + ')');
  return satirlar.join('\n');
}

async function sorHazirla(etkilesimsiz) {
  if (etkilesimsiz || !process.stdin.isTTY || !process.stdout.isTTY) return { sor: undefined, kapat() {} };
  const { createInterface } = await import('node:readline/promises');
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return { sor: (soru) => rl.question(soru), kapat: () => rl.close() };
}

const SECENEKLER = Object.freeze({
  depo: { type: 'string' },
  kaynak: { type: 'string' },
  tag: { type: 'string' },
  ev: { type: 'string' },
  kok: { type: 'string' },
  platform: { type: 'string' },
  proje: { type: 'string' },
  opsiyoneller: { type: 'string' },
  'opsiyoneller-ekle': { type: 'string' },
  'chrome-uygulama': { type: 'string' },
  'chrome-kisisel': { type: 'string' },
  'chrome-kisayol': { type: 'string' },
  check: { type: 'boolean' },
  bolum: { type: 'string' },
  secim: { type: 'string' },
  guncelle: { type: 'boolean' },
  'kuru-calisma': { type: 'boolean' },
  'arac-yok': { type: 'boolean' },
  'kullanici-onayi': { type: 'boolean' },
  'lisans-onayi': { type: 'boolean' },
  etkilesimsiz: { type: 'boolean' },
  json: { type: 'boolean' },
  konu: { type: 'string' },
  ozet: { type: 'string' },
  'ozet-dosya': { type: 'string' },
  onay: { type: 'boolean' },
  sunucu: { type: 'string' },
  hazirla: { type: 'boolean' },
  maskesiz: { type: 'boolean' },
  'shim-yok': { type: 'boolean' },
  canli: { type: 'boolean' },
  yardim: { type: 'boolean' },
  help: { type: 'boolean' }
});

function argumanlariCoz() {
  try {
    return parseArgs({ allowPositionals: true, options: SECENEKLER });
  } catch (hata) {
    console.error('Kullanım hatası: ' + hata.message + '\n' + KULLANIM);
    process.exit(2);
  }
}

async function komutYurut(komut, degerler, ev, kok, depo, etkilesim, positionals = []) {
  if (komut === 'proje') {
    return projeCalistir({
      altKomut: positionals[1] || '', adlar: positionals.slice(2).map(String), bolum: degerler.bolum, secim: degerler.secim,
      proje: degerler.proje, platform: degerler.platform, ev, guncelle: degerler.guncelle, lisansOnayi: degerler['lisans-onayi'] === true,
      kuruCalisma: degerler['kuru-calisma'] === true
    });
  }
  if (komut === 'sync') {
    return syncCalistir({
      depo, ev, kok, tag: degerler.tag || '', platform: degerler.platform, proje: degerler.proje,
      opsiyoneller: degerler.opsiyoneller, opsiyonellerEkle: degerler['opsiyoneller-ekle'], chrome: chromeSecenekleri(degerler),
      kuruCalisma: degerler.check === true || degerler['kuru-calisma'] === true,
      kullaniciOnayi: degerler['kullanici-onayi'] === true,
      aracYok: degerler['arac-yok'] === true, sor: etkilesim.sor, tespit: true
    });
  }
  if (komut === 'runtime') return runtimeCalistir({ ev, kok, depo: degerler.depo, surum: degerler.tag, kuruCalisma: degerler.check === true || degerler['kuru-calisma'] === true });
  if (komut === 'status') return statusCalistir({ depo, ev, kok, platform: degerler.platform, proje: degerler.proje });
  if (komut === 'doctor') return doctorCalistir({ depo, ev, platform: degerler.platform, canli: degerler.canli === true, json: degerler.json === true });
  if (komut === 'init') {
    return initCalistir({
      depo, kaynak: degerler.kaynak, tag: degerler.tag || '', ev, kok, platform: degerler.platform, proje: degerler.proje,
      opsiyoneller: degerler.opsiyoneller, chrome: chromeSecenekleri(degerler), sor: etkilesim.sor,
      kuruCalisma: degerler.check === true || degerler['kuru-calisma'] === true,
      kullaniciOnayi: degerler['kullanici-onayi'] === true,
      shimKur: degerler['shim-yok'] !== true, aracYok: degerler['arac-yok'] === true
    });
  }
  if (komut === 'geri-bildir') {
    return geriBildirCalistir({
      konu: degerler.konu, ozet: degerler.ozet, ozetDosya: degerler['ozet-dosya'], dosyalar: positionals.slice(1),
      onay: degerler.onay === true, sunucu: degerler.sunucu, hazirla: degerler.hazirla === true, ev
    }, { sor: etkilesim.sor });
  }
  console.error('Bilinmeyen komut: ' + komut + '\n' + KULLANIM);
  process.exit(2);
}

async function ana() {
  const cozum = argumanlariCoz();
  const degerler = cozum.values;
  const komut = cozum.positionals[0];
  if (degerler.yardim || degerler.help) { console.log(KULLANIM); return; }
  if (!komut) { console.log(KULLANIM); process.exitCode = 2; return; }
  const ev = degerler.ev ? path.resolve(degerler.ev) : os.homedir();
  const varsayilan = varsayilanlar(ev);
  const depo = degerler.depo ? path.resolve(degerler.depo) : varsayilan.depo;
  const kok = degerler.kok ? path.resolve(degerler.kok) : varsayilan.kok;
  const etkilesim = await sorHazirla(degerler.etkilesimsiz === true);
  try {
    const sonuc = await komutYurut(komut, degerler, ev, kok, depo, etkilesim, cozum.positionals);
    if (degerler.json) process.stdout.write(maskele(JSON.stringify(sonuc, null, 2), ev, degerler.maskesiz === true) + '\n');
    else process.stdout.write(maskele(insanRapor(komut, sonuc), ev, degerler.maskesiz === true) + '\n');
    if (komut === 'doctor' || komut === 'proje' || komut === 'geri-bildir') process.exitCode = sonuc.kod;
  } catch (hata) {
    console.error('Hata: ' + maskele(hata instanceof Error ? hata.message : String(hata), ev, degerler.maskesiz === true));
    process.exitCode = 1;
  } finally {
    etkilesim.kapat();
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
