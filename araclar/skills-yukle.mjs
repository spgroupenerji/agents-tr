#!/usr/bin/env node
// Proje bazlı beceri paketlerini (02-proje-yuklenecekler) depoya yükler: paketten yalnız seçilen becerileri <repo>/.agents/skills altına kopyalar.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

export const MANIFEST_ADI = 'tr-yukleme.json';
export const PAKET_DESENI = /^[\w.-]{1,80}$/;

// Depo kökünü git'ten, yoksa .git dizinini yukarı arayarak bulur; ikisi de yoksa çalışma dizini kullanılır.
export function depoKoku(baslangic = process.cwd()) {
  try {
    const kok = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: baslangic, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (kok) return path.resolve(kok);
  } catch {
    // git yoksa aşağıdaki .git taraması devreye girer.
  }
  let dizin = path.resolve(baslangic);
  for (;;) {
    if (fs.existsSync(path.join(dizin, '.git'))) return dizin;
    const ust = path.dirname(dizin);
    if (ust === dizin) return path.resolve(baslangic);
    dizin = ust;
  }
}

export function paketAdiGecerliMi(ad) {
  return typeof ad === 'string' && PAKET_DESENI.test(ad) && !ad.startsWith('-') && ad !== '.' && ad !== '..';
}

// Paket dizinindeki SKILL.md taşıyan beceri klasörlerini döndürür; yol adları tek parça olmalıdır.
export function paketBecerileri(paketDizini) {
  if (!fs.existsSync(paketDizini) || !fs.statSync(paketDizini).isDirectory()) return [];
  return fs.readdirSync(paketDizini)
    .filter((ad) => ad !== '.' && ad !== '..' && path.basename(ad) === ad && fs.existsSync(path.join(paketDizini, ad, 'SKILL.md')))
    .sort();
}

export function manifestOku(hedefKok) {
  const yol = path.join(hedefKok, MANIFEST_ADI);
  try {
    const veri = JSON.parse(fs.readFileSync(yol, 'utf8'));
    return veri && veri.surum === 1 && veri.paketler && typeof veri.paketler === 'object' ? veri : { surum: 1, paketler: {} };
  } catch {
    return { surum: 1, paketler: {} };
  }
}

function manifestYaz(hedefKok, manifest) {
  fs.mkdirSync(hedefKok, { recursive: true });
  fs.writeFileSync(path.join(hedefKok, MANIFEST_ADI), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
}

function sahipler(manifest) {
  const harita = new Map();
  for (const [paket, kayit] of Object.entries(manifest.paketler)) {
    for (const beceri of kayit.beceriler || []) harita.set(beceri, paket);
  }
  return harita;
}

// Paketi hedef depoya kopyalar; kayıtlı olmayan mevcut beceriye dokunmaz, çakışmayı raporlar.
export function paketYukle({ paket, paketKoku, hedefKok, kuruCalisma = false }) {
  if (!paketAdiGecerliMi(paket)) throw new Error('paket adı geçersiz: ' + String(paket));
  const kaynak = path.join(paketKoku, paket);
  const beceriler = paketBecerileri(kaynak);
  if (!beceriler.length) throw new Error('paket bulunamadı ya da boş: ' + paket);
  const manifest = manifestOku(hedefKok);
  const sahip = sahipler(manifest);
  const tasinan = [];
  const atlanan = [];
  for (const beceri of beceriler) {
    const hedef = path.join(hedefKok, 'skills', beceri);
    const mevcutSahip = sahip.get(beceri);
    if (fs.existsSync(hedef)) {
      if (mevcutSahip === paket) continue;
      atlanan.push({ beceri, neden: mevcutSahip ? 'baska-paket' : 'yonetilmiyor' });
      continue;
    }
    if (!kuruCalisma) {
      fs.mkdirSync(path.dirname(hedef), { recursive: true });
      fs.cpSync(path.join(kaynak, beceri), hedef, { recursive: true });
    }
    tasinan.push(beceri);
  }
  if (!kuruCalisma) {
    const onceki = manifest.paketler[paket]?.beceriler || [];
    manifest.paketler[paket] = {
      kaynak,
      yuklenme: new Date().toISOString(),
      beceriler: [...new Set([...onceki, ...tasinan])].sort()
    };
    manifestYaz(hedefKok, manifest);
  }
  return { paket, kaynak, hedef: path.join(hedefKok, 'skills'), tasinan, atlanan };
}

// Yalnız bu paketin kaydettiği becerileri siler; başka paketin ya da kullanıcının dizinine dokunmaz.
export function paketKaldir({ paket, hedefKok, kuruCalisma = false }) {
  if (!paketAdiGecerliMi(paket)) throw new Error('paket adı geçersiz: ' + String(paket));
  const manifest = manifestOku(hedefKok);
  const kayit = manifest.paketler[paket];
  if (!kayit) throw new Error('bu depoda yüklü değil: ' + paket);
  const digerSahip = new Map();
  for (const [ad, veri] of Object.entries(manifest.paketler)) {
    if (ad === paket) continue;
    for (const beceri of veri.beceriler || []) digerSahip.set(beceri, ad);
  }
  const silinen = [];
  const atlanan = [];
  for (const beceri of kayit.beceriler || []) {
    if (digerSahip.has(beceri)) { atlanan.push({ beceri, neden: 'baska-paket' }); continue; }
    const hedef = path.join(hedefKok, 'skills', beceri);
    if (!kuruCalisma && fs.existsSync(hedef)) fs.rmSync(hedef, { recursive: true, force: true });
    silinen.push(beceri);
  }
  if (!kuruCalisma) {
    delete manifest.paketler[paket];
    manifestYaz(hedefKok, manifest);
  }
  return { paket, silinen, atlanan };
}

export function paketListesi(paketKoku) {
  if (!fs.existsSync(paketKoku)) return [];
  return fs.readdirSync(paketKoku)
    .filter((ad) => paketAdiGecerliMi(ad) && fs.statSync(path.join(paketKoku, ad)).isDirectory())
    .sort()
    .map((ad) => ({ paket: ad, beceri: paketBecerileri(path.join(paketKoku, ad)).length }));
}

export function depoDurumu({ hedefKok }) {
  const manifest = manifestOku(hedefKok);
  return Object.entries(manifest.paketler).map(([paket, kayit]) => {
    const eksik = (kayit.beceriler || []).filter((beceri) => !fs.existsSync(path.join(hedefKok, 'skills', beceri)));
    return { paket, kaynak: kayit.kaynak, yuklenme: kayit.yuklenme, beceri: (kayit.beceriler || []).length, eksik };
  });
}

function yaz(sonuc, json) {
  if (json) { console.log(JSON.stringify(sonuc, null, 2)); return; }
  if (Array.isArray(sonuc)) {
    if (!sonuc.length) { console.log('(bu depoda yüklü paket yok)'); return; }
    for (const oge of sonuc) {
      if (oge.paket && oge.beceri !== undefined) console.log(oge.paket + ' | ' + oge.beceri + ' beceri' + (oge.eksik && oge.eksik.length ? ' | eksik: ' + oge.eksik.join(', ') : ''));
      else console.log(JSON.stringify(oge));
    }
    return;
  }
  if (sonuc.liste) {
    for (const p of sonuc.liste) console.log(p.paket + ' | ' + p.beceri + ' beceri');
    return;
  }
  if (sonuc.tasinan) {
    console.log(sonuc.paket + ' -> ' + sonuc.hedef + ' | taşınan ' + sonuc.tasinan.length + ' | atlanan ' + sonuc.atlanan.length);
    for (const a of sonuc.atlanan) console.log('  atlandı: ' + a.beceri + ' (' + a.neden + ')');
    console.log('İpucu: .agents/ dizinini depo .gitignore\'ına ekle ya da bilinçli commit et; beceriler yeni oturumda okunur.');
    return;
  }
  if (sonuc.silinen) {
    console.log(sonuc.paket + ' | silinen ' + sonuc.silinen.length + ' | atlanan ' + sonuc.atlanan.length);
    for (const a of sonuc.atlanan) console.log('  atlandı: ' + a.beceri + ' (' + a.neden + ')');
    return;
  }
  console.log(JSON.stringify(sonuc, null, 2));
}

async function ana() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      ev: { type: 'string', default: os.homedir() },
      'paket-koku': { type: 'string', default: '' },
      hedef: { type: 'string', default: '' },
      json: { type: 'boolean', default: false },
      'kuru-calisma': { type: 'boolean', default: false },
      yardim: { type: 'boolean', default: false }
    }
  });
  const paketKoku = values['paket-koku'] || path.join(values.ev, '.agents', 'skills-packs');
  const hedefKok = values.hedef || path.join(depoKoku(), '.agents');
  const komut = positionals[0] || 'durum';
  const paket = positionals[1] || '';
  if (values.yardim || komut === 'yardim') {
    console.log('Kullanım: node skills-yukle.mjs liste | durum | yukle <paket> | kaldir <paket> | temizle [--json] [--kuru-calisma]');
    console.log('Hedef: <repo>/.agents/skills (git kökü); paketler: ~/.agents/skills-packs');
    return;
  }
  if (komut === 'liste') { yaz({ liste: paketListesi(paketKoku) }, values.json); return; }
  if (komut === 'durum') { yaz(depoDurumu({ hedefKok }), values.json); return; }
  if (komut === 'yukle') { yaz(paketYukle({ paket, paketKoku, hedefKok, kuruCalisma: values['kuru-calisma'] }), values.json); return; }
  if (komut === 'kaldir') { yaz(paketKaldir({ paket, hedefKok, kuruCalisma: values['kuru-calisma'] }), values.json); return; }
  if (komut === 'temizle') {
    const manifest = manifestOku(hedefKok);
    const sonuc = { silinen: [], atlanan: [] };
    for (const ad of Object.keys(manifest.paketler)) {
      const r = paketKaldir({ paket: ad, hedefKok, kuruCalisma: values['kuru-calisma'] });
      sonuc.silinen.push(...r.silinen);
      sonuc.atlanan.push(...r.atlanan);
    }
    yaz(sonuc, values.json);
    return;
  }
  throw new Error('bilinmeyen komut: ' + komut + '; liste, durum, yukle, kaldir, temizle');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  ana().catch((e) => {
    console.error('Beceri yükleme hatası: ' + (e instanceof Error ? e.message : String(e)));
    process.exit(1);
  });
}
