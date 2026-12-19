#!/usr/bin/env node
// temizle: kurulum atığını planlar/uygular; kaldir: kurulumun tersini yalnız listeler (asla yazmaz, silmez, koşmaz).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { PLATFORM_ADLARI, varsayilanKok } from './mcp-tarifleri.mjs';
import { komutYoluBul } from './tarayici/sarmala.mjs';

const MANIFEST_ADI = 'kurulum.json';
const FASTSH_BAK_UZANTI = '.fastsh.bak';
const FASTSH_BAK_DIZINLERI = Object.freeze([Object.freeze(['.zcode']), Object.freeze(['.zcode', 'cli']), Object.freeze(['.gemini', 'config'])]);
const CONTEXT_MODE_YEDEKLERI = Object.freeze(['.context-mode', 'backups']);
const KULLANIM_DIZINI = 'kullanim';
const YEDEK_DIZINI = 'yedek';
const FASTSH_KISAYOL_ADI = 'fastsh.lnk';
const KURAL_SONEKI = 'AGENTS.md';
const KANCA_DOSYA_SONEKI = 'hooks.json';
const KAPANIS_ACIKLAMA = ' dizinini sil — önce incele; ajanları yeniden başlat';
const MCP_ONEKLERI = Object.freeze({ zcode: 'mcp.servers.', antigravity: 'mcpServers.', opencode: 'mcp.servers.' });
const NPM_CLI_GORELI = Object.freeze(['node_modules', 'npm', 'bin', 'npm-cli.js']);
const ONBELLEK_KOMUTLARI = Object.freeze([
  Object.freeze({ arac: 'uv', komut: Object.freeze(['uv', 'cache', 'clean']) }),
  Object.freeze({ arac: 'npm', komut: Object.freeze(['npm', 'cache', 'clean', '--force']) })
]);
const DO_NOT_TRACK = '1';
const YOL_KUCULT = process.platform === 'win32' || process.platform === 'darwin';

function diziAl(deger) {
  return Array.isArray(deger) ? deger : [];
}

function gerc(yol) {
  try { return fs.realpathSync(yol); } catch { return path.resolve(yol); }
}

function yolEsit(a, b) {
  return YOL_KUCULT ? String(a).toLowerCase() === String(b).toLowerCase() : a === b;
}

function yolAltinda(alt, ust) {
  const sinir = ust.endsWith(path.sep) ? ust : ust + path.sep;
  return YOL_KUCULT ? alt.toLowerCase().startsWith(sinir.toLowerCase()) : alt.startsWith(sinir);
}

function dosyaBoyutu(yol) {
  try { return fs.statSync(yol).size; } catch { return 0; }
}

function dizinBoyutu(yol) {
  let toplam = 0;
  const gez = (dizin) => {
    for (const ad of fs.readdirSync(dizin)) {
      const tam = path.join(dizin, ad);
      const ist = fs.statSync(tam);
      if (ist.isDirectory()) gez(tam);
      else toplam += ist.size;
    }
  };
  try { gez(yol); } catch { /* erişilemeyen kısımlar sayılmaz */ }
  return toplam;
}

function npmCliYolu() {
  const yol = path.join(path.dirname(process.execPath), ...NPM_CLI_GORELI);
  return fs.existsSync(yol) ? yol : '';
}

function varsayilanKomutBul(ad, ev) {
  if (ad === 'npm') return npmCliYolu();
  return komutYoluBul(ad, { kok: ev || os.homedir() });
}

// --gecici güvenliği: gerçek yol var olan bir dizin olmalı; tmp'nin kendisi, ev, repo ya da bunların üst dizini olamaz; tmp altında olmalı.
function geciciDenetle(geciciListesi, { ev, kok, tmp, hatalar }) {
  const gecerli = [];
  const tmpG = gerc(tmp);
  const evG = gerc(ev);
  const kokG = gerc(kok);
  for (const yol of geciciListesi) {
    const gercek = gerc(yol);
    let ist = null;
    try { ist = fs.statSync(gercek); } catch { ist = null; }
    if (!ist) { hatalar.push('geçici dizin güvenli değil: ' + yol + ' — yol yok ya da erişilemiyor'); continue; }
    if (!ist.isDirectory()) { hatalar.push('geçici dizin güvenli değil: ' + yol + ' — bu bir dizin değil'); continue; }
    if (yolEsit(gercek, tmpG)) { hatalar.push('geçici dizin güvenli değil: ' + yol + ' — tmp dizininin kendisi olamaz'); continue; }
    if (yolEsit(gercek, evG)) { hatalar.push('geçici dizin güvenli değil: ' + yol + ' — ev dizini olamaz'); continue; }
    if (yolEsit(gercek, kokG)) { hatalar.push('geçici dizin güvenli değil: ' + yol + ' — repo dizini olamaz'); continue; }
    if (yolAltinda(evG, gercek)) { hatalar.push('geçici dizin güvenli değil: ' + yol + ' — ev dizininin üst dizini olamaz'); continue; }
    if (yolAltinda(kokG, gercek)) { hatalar.push('geçici dizin güvenli değil: ' + yol + ' — repo dizininin üst dizini olamaz'); continue; }
    if (!yolAltinda(gercek, tmpG)) { hatalar.push('geçici dizin güvenli değil: ' + yol + ' — tmp altında olmalı (' + tmp + ')'); continue; }
    gecerli.push(gercek);
  }
  return gecerli;
}

export function temizlikPlani(baglam = {}) {
  const ev = baglam.ev || os.homedir();
  const kok = baglam.kok || varsayilanKok();
  const tmp = baglam.tmp || os.tmpdir();
  const onbellek = baglam.onbellek === true;
  const komutBul = typeof baglam.komutBul === 'function' ? (ad) => baglam.komutBul(ad) : (ad) => varsayilanKomutBul(ad, ev);
  const ogeler = [];
  const rapor = [];
  const hatalar = [];
  const notlar = [];
  for (const parcalar of FASTSH_BAK_DIZINLERI) {
    const dizin = path.join(ev, ...parcalar);
    let adlar = [];
    try { adlar = fs.readdirSync(dizin); } catch { continue; }
    for (const ad of adlar.sort()) {
      if (!ad.endsWith(FASTSH_BAK_UZANTI)) continue;
      const yol = path.join(dizin, ad);
      let ist = null;
      try { ist = fs.statSync(yol); } catch { continue; }
      if (ist.isFile()) ogeler.push({ tur: 'dosya', yol, bayt: ist.size });
    }
  }
  const cmKoku = path.join(ev, ...CONTEXT_MODE_YEDEKLERI);
  let cmAdlar = [];
  try { cmAdlar = fs.readdirSync(cmKoku); } catch { cmAdlar = []; }
  for (const ad of cmAdlar.sort()) {
    const yol = path.join(cmKoku, ad);
    let ist = null;
    try { ist = fs.statSync(yol); } catch { continue; }
    if (ist.isDirectory()) ogeler.push({ tur: 'dizin', yol, bayt: dizinBoyutu(yol) });
  }
  const gecerliGecici = geciciDenetle(diziAl(baglam.gecici), { ev, kok, tmp, hatalar });
  for (const yol of gecerliGecici) ogeler.push({ tur: 'dizin', yol, bayt: dizinBoyutu(yol) });
  if (onbellek) {
    for (const kayit of ONBELLEK_KOMUTLARI) {
      const yol = komutBul(kayit.arac);
      if (yol) ogeler.push({ tur: 'komut', yol, bayt: null, komut: [...kayit.komut] });
      else notlar.push(kayit.arac + " bulunamadı; '" + kayit.komut.join(' ') + "' atlandı");
    }
  }
  const kullanim = path.join(kok, KULLANIM_DIZINI);
  let kAdlar = [];
  try { kAdlar = fs.readdirSync(kullanim); } catch { kAdlar = []; }
  for (const ad of kAdlar.sort()) {
    if (!ad.endsWith('.jsonl')) continue;
    const yol = path.join(kullanim, ad);
    if (fs.statSync(yol).isFile()) rapor.push({ tur: 'gunluk', yol, bayt: dosyaBoyutu(yol) });
  }
  const yedekDizini = path.join(kok, YEDEK_DIZINI);
  if (fs.existsSync(yedekDizini)) rapor.push({ tur: 'yedek', yol: yedekDizini, bayt: dizinBoyutu(yedekDizini) });
  const kisayolYolu = path.join(ev, 'AppData', 'Roaming', 'Microsoft', 'Windows', 'Start Menu', 'Programs', FASTSH_KISAYOL_ADI);
  if (fs.existsSync(kisayolYolu)) rapor.push({ tur: 'kisayol', yol: kisayolYolu, bayt: dosyaBoyutu(kisayolYolu) });
  return { ogeler, rapor, hatalar, notlar };
}

function komutCagrisi(oge) {
  const komut = diziAl(oge.komut);
  if (komut[0] === 'npm') return { dosya: process.execPath, args: [oge.yol, ...komut.slice(1)] };
  return { dosya: oge.yol, args: komut.slice(1) };
}

function gercekKos(dosya, args, secenekler = {}) {
  const sonuc = spawnSync(dosya, args, { encoding: 'utf8', env: { ...process.env, ...(secenekler.env || {}) } });
  if (sonuc.status !== 0) throw new Error('komut başarısız (' + sonuc.status + '): ' + dosya + ' ' + args.join(' '));
  return sonuc.stdout || '';
}

function manifestOkuSerbest(kok) {
  const yol = path.join(kok, MANIFEST_ADI);
  if (!fs.existsSync(yol)) return { surum: '', olusturma: '', guncelleme: '', temizlenenler: [] };
  try { return JSON.parse(fs.readFileSync(yol, 'utf8')) || {}; } catch (hata) {
    throw new Error('kurulum.json okunamadı (geçersiz JSON): ' + yol + ' — ' + hata.message);
  }
}

function manifestTemizlenenEkle(kok, manifest, kayitlar) {
  const zaman = new Date().toISOString();
  const mevcut = diziAl(manifest.temizlenenler);
  const bilinen = new Set(mevcut.map((k) => String(k && k.yol)));
  const birlesik = [...mevcut, ...kayitlar.filter((k) => !bilinen.has(String(k.yol))).map((k) => ({ ...k, zaman }))];
  if (birlesik.length === mevcut.length) return;
  fs.mkdirSync(kok, { recursive: true });
  const yol = path.join(kok, MANIFEST_ADI);
  const gecici = yol + '.tmp';
  fs.writeFileSync(gecici, JSON.stringify({ ...manifest, temizlenenler: birlesik }, null, 2) + '\n', 'utf8');
  fs.renameSync(gecici, yol);
}

export function temizlikUygula(plan, baglam = {}, secenekler = {}) {
  const kok = baglam.kok;
  if (!kok) throw new Error('temizlikUygula için baglam.kok gereklidir');
  const kos = typeof secenekler.kos === 'function' ? secenekler.kos : gercekKos;
  const manifest = manifestOkuSerbest(kok);
  const korunanlar = [gerc(baglam.ev || os.homedir()), gerc(kok), gerc(baglam.tmp || os.tmpdir())];
  const silinen = [];
  const kosulan = [];
  const basarisiz = [];
  let toplamBayt = 0;
  for (const oge of diziAl(plan && plan.ogeler)) {
    if (oge.tur === 'komut') {
      const cagri = komutCagrisi(oge);
      try {
        kos(cagri.dosya, cagri.args, { env: { DO_NOT_TRACK } });
        kosulan.push({ komut: diziAl(oge.komut).join(' '), yol: oge.yol });
      } catch (hata) {
        basarisiz.push({ tur: 'komut', yol: diziAl(oge.komut).join(' '), hata: String((hata && hata.message) || hata) });
      }
      continue;
    }
    const yol = String(oge.yol || '');
    if (!yol) continue;
    if (korunanlar.some((k) => yolEsit(gerc(yol), k))) {
      basarisiz.push({ tur: oge.tur, yol, hata: 'korunan kök dizin silinemez' });
      continue;
    }
    let ist = null;
    try { ist = fs.statSync(yol); } catch { ist = null; }
    if (!ist) continue;
    try {
      fs.rmSync(yol, { recursive: true, force: true });
      silinen.push({ tur: oge.tur, yol, bayt: Number(oge.bayt) || 0 });
      toplamBayt += Number(oge.bayt) || 0;
    } catch (hata) {
      basarisiz.push({ tur: oge.tur, yol, hata: String((hata && hata.message) || hata) });
    }
  }
  if (silinen.length || kosulan.length) {
    manifestTemizlenenEkle(kok, manifest, [
      ...silinen.map((s) => ({ tur: s.tur, yol: s.yol, bayt: s.bayt })),
      ...kosulan.map((k) => ({ tur: 'komut', yol: k.komut, bayt: null }))
    ]);
  }
  return { silinen, kosulan, toplamBayt, basarisiz };
}

function kurulumOku(kok) {
  const yol = path.join(kok, MANIFEST_ADI);
  if (!fs.existsSync(yol)) {
    throw new Error("Kurulum manifesti yok: " + yol + " — önce 'ajan-yaz uygula' koşun; ayrıntı için KURULUM.md §9'a bakın.");
  }
  try { return JSON.parse(fs.readFileSync(yol, 'utf8')) || {}; } catch (hata) {
    throw new Error("kurulum.json okunamadı (geçersiz JSON): " + yol + " — ayrıntı için KURULUM.md §9'a bakın; " + hata.message);
  }
}

function platformSiralisi(manifest) {
  const bildirilen = diziAl(manifest.platformlar);
  const gruplar = { ...(manifest.sunucular || {}), ...(manifest.dosyalar || {}), ...(manifest.kancalar || {}) };
  const kaynak = bildirilen.length ? bildirilen : Object.keys(gruplar);
  return [...PLATFORM_ADLARI.filter((p) => kaynak.includes(p)), ...kaynak.filter((p) => !PLATFORM_ADLARI.includes(p))];
}

function aracAciklamasi(arac, ev) {
  switch (arac.yontem) {
    case 'npm-global': return 'npm uninstall -g ' + arac.ad;
    case 'uv-tool': return 'uv tool uninstall ' + arac.ad;
    case 'pipx': return 'pipx uninstall ' + arac.ad;
    case 'skill-kopya': return path.join(ev, '.agents', 'skills', String(arac.ad)) + ' dizinini silin';
    default: return 'elle kaldırın (yöntem bilinmiyor: ' + (arac.yontem || '?') + ')';
  }
}

function pathEkiParcala(oge) {
  if (oge && typeof oge === 'object') return { platform: oge.platform ?? null, hedef: String(oge.dizin ?? oge.yol ?? '') };
  return { platform: null, hedef: String(oge) };
}

export function kaldirmaPlani(secenek = {}) {
  const kok = secenek.kok;
  if (!kok) throw new Error('kaldirmaPlani için kok gereklidir');
  const ev = secenek.ev || os.homedir();
  const manifest = kurulumOku(kok);
  const sunucular = manifest.sunucular && typeof manifest.sunucular === 'object' ? manifest.sunucular : {};
  const dosyalar = manifest.dosyalar && typeof manifest.dosyalar === 'object' ? manifest.dosyalar : {};
  const kancalar = manifest.kancalar && typeof manifest.kancalar === 'object' ? manifest.kancalar : {};
  const yedekler = diziAl(manifest.yedekler);
  const adimlar = [];
  const notlar = [];
  for (const p of platformSiralisi(manifest)) {
    const dosyaListesi = diziAl(dosyalar[p]).map(String);
    const yapilandirma = dosyaListesi.find((y) => !y.endsWith(KURAL_SONEKI)) || '';
    const kancaDosyasi = dosyaListesi.find((y) => y.endsWith(KANCA_DOSYA_SONEKI)) || yapilandirma;
    for (const ad of diziAl(sunucular[p])) {
      adimlar.push({ platform: p, tur: 'mcp', hedef: (MCP_ONEKLERI[p] || 'mcp.servers.') + ad, aciklama: (yapilandirma ? yapilandirma + ' içinde ' : '') + 'bu anahtarı kaldırın' });
    }
    for (const kayit of diziAl(kancalar[p])) {
      adimlar.push({ platform: p, tur: 'kanca', hedef: String(kayit), aciklama: (kancaDosyasi ? kancaDosyasi + ' içinde ' : '') + 'bu kanca grubunu kaldırın (upstream kancalarına dokunmayın)' });
    }
    for (const kural of dosyaListesi.filter((y) => y.endsWith(KURAL_SONEKI))) {
      const yedek = yedekler.find((y) => y && y.platform === p && (y.dosya === kural || String(y.dosya || '').endsWith(kural)));
      adimlar.push({ platform: p, tur: 'kural', hedef: kural, aciklama: yedek ? 'yedekten geri yükleyin: ' + yedek.yedek : 'yönetilen blokları çıkarın ya da dosyayı silin' });
    }
    for (const oge of diziAl(manifest.pathEkleri)) {
      const parca = pathEkiParcala(oge);
      if (parca.platform !== p) continue;
      adimlar.push({ platform: p, tur: 'path', hedef: parca.hedef, aciklama: 'PATH kaydından çıkarın' });
    }
  }
  for (const arac of diziAl(manifest.araclar)) {
    const kayit = arac && typeof arac === 'object' ? arac : { ad: String(arac), yontem: '' };
    adimlar.push({ platform: null, tur: 'arac', hedef: String(kayit.ad), aciklama: aracAciklamasi(kayit, ev) });
  }
  for (const oge of diziAl(manifest.pathEkleri)) {
    const parca = pathEkiParcala(oge);
    if (parca.platform === null) adimlar.push({ platform: null, tur: 'path', hedef: parca.hedef, aciklama: 'PATH kaydından çıkarın' });
  }
  for (const ks of diziAl(manifest.kisayolar)) {
    adimlar.push({ platform: null, tur: 'kisayol', hedef: ks && typeof ks === 'object' ? String(ks.yol ?? ks.dizin ?? '') : String(ks), aciklama: 'Kısayol dosyasını silin' });
  }
  adimlar.push({ platform: null, tur: 'kapanis', hedef: kok, aciklama: kok + KAPANIS_ACIKLAMA });
  notlar.push('kaldir yalnız listeler: hiçbir dosya yazılmaz, silinmez, komut çalıştırılmaz.');
  if (PLATFORM_ADLARI.some((p) => diziAl(sunucular[p]).includes('fastsh'))) {
    notlar.push("fastsh MCP girdisi fastsh kurucusunun mülküdür; kaldırmak için 'fastsh uninstall' kullanın.");
  }
  return { adimlar, notlar };
}

function maskeleKur(ev, maskesiz) {
  const hedefler = [
    [ev, '%USERPROFILE%'],
    [process.env.LOCALAPPDATA || '', '%LOCALAPPDATA%'],
    [process.env.APPDATA || '', '%APPDATA%']
  ].filter(([kaynak]) => kaynak && kaynak.trim()).sort((a, b) => b[0].length - a[0].length);
  if (maskesiz || !hedefler.length) return (metin) => String(metin);
  return (metin) => {
    let sonuc = String(metin);
    for (const [kaynak, etiket] of hedefler) {
      sonuc = sonuc.split(kaynak + path.sep).join(etiket + path.sep);
      if (sonuc === kaynak) sonuc = etiket;
    }
    return sonuc;
  };
}

function derinMaske(deger, maskele) {
  if (typeof deger === 'string') return maskele(deger);
  if (Array.isArray(deger)) return deger.map((o) => derinMaske(o, maskele));
  if (deger && typeof deger === 'object') {
    const sonuc = {};
    for (const [anahtar, ic] of Object.entries(deger)) sonuc[anahtar] = derinMaske(ic, maskele);
    return sonuc;
  }
  return deger;
}

function geciciArgumanlari(argv) {
  const sonuc = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--gecici' && argv[i + 1] && !argv[i + 1].startsWith('--')) sonuc.push(argv[i + 1]);
  }
  return sonuc;
}

function planYazdir(plan, maskele, json) {
  if (json) { console.log(JSON.stringify(derinMaske(plan, maskele), null, 2)); return; }
  const toplamBayt = plan.ogeler.reduce((s, o) => s + (o.bayt || 0), 0);
  console.log('temizlik planı: ' + plan.ogeler.length + ' öge, ' + toplamBayt + ' bayt');
  for (const oge of plan.ogeler) {
    if (oge.tur === 'komut') console.log('[komut] ' + oge.komut.join(' '));
    else console.log('[' + oge.tur + '] ' + maskele(oge.yol) + ' | ' + (oge.bayt || 0) + ' bayt');
  }
  for (const r of plan.rapor) console.log('rapor: [' + r.tur + '] ' + maskele(r.yol) + ' | ' + (r.bayt || 0) + ' bayt (silinmez)');
  for (const n of plan.notlar) console.log('not: ' + maskele(n));
}

function uygulamaYazdir(sonuc, maskele, json) {
  if (json) { console.log(JSON.stringify(derinMaske(sonuc, maskele), null, 2)); return; }
  for (const s of sonuc.silinen) console.log('silindi: ' + maskele(s.yol));
  for (const k of sonuc.kosulan) console.log('koşuldu: ' + k.komut);
  console.log('temizlenen atık: ' + sonuc.silinen.length + ' öge, ' + sonuc.toplamBayt + ' bayt');
}

function kaldirYazdir(plan, maskele, json) {
  if (json) { console.log(JSON.stringify(derinMaske(plan, maskele), null, 2)); return; }
  console.log('kaldir planı: ' + plan.adimlar.length + ' adım (yalnız liste — hiçbir dosya yazılmaz, silinmez, komut çalıştırılmaz)');
  for (const adim of plan.adimlar) {
    console.log('[' + (adim.platform || 'genel') + '] ' + adim.tur + ' | ' + maskele(adim.hedef) + ' | ' + maskele(adim.aciklama));
  }
  for (const n of plan.notlar) console.log('not: ' + maskele(n));
}

function ana() {
  const argv = process.argv.slice(2);
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      plan: { type: 'boolean', default: false },
      uygula: { type: 'boolean', default: false },
      kok: { type: 'string', default: '' },
      gecici: { type: 'string', default: '' },
      onbellek: { type: 'boolean', default: false },
      json: { type: 'boolean', default: false },
      maskesiz: { type: 'boolean', default: false }
    }
  });
  const komut = positionals[0] || 'temizle';
  const maskele = maskeleKur(os.homedir(), values.maskesiz);
  if (komut !== 'temizle' && komut !== 'kaldir') {
    console.error('bilinmeyen komut: ' + komut + ' — temizle | kaldir');
    process.exit(2);
  }
  const kok = values.kok || varsayilanKok();
  if (komut === 'kaldir') {
    if (values.uygula) {
      console.error('kaldir yalnız --plan ile listeler: hiçbir dosya silinmez, komut çalıştırılmaz.');
      process.exit(2);
    }
    let plan;
    try { plan = kaldirmaPlani({ kok }); } catch (hata) { console.error(maskele(hata.message)); process.exit(1); }
    kaldirYazdir(plan, maskele, values.json);
    return;
  }
  const baglam = { ev: os.homedir(), kok, tmp: os.tmpdir(), gecici: geciciArgumanlari(argv), onbellek: values.onbellek };
  const plan = temizlikPlani(baglam);
  if (plan.hatalar.length) {
    for (const hata of plan.hatalar) console.error('hata: ' + maskele(hata));
    console.error('hiçbir dosya silinmedi; geçersiz girdileri düzeltip yeniden koşun.');
    process.exit(1);
  }
  if (!values.uygula) { planYazdir(plan, maskele, values.json); return; }
  const sonuc = temizlikUygula(plan, baglam);
  uygulamaYazdir(sonuc, maskele, values.json);
  if (sonuc.basarisiz.length) {
    for (const b of sonuc.basarisiz) console.error('başarısız: ' + maskele(b.yol) + ' — ' + b.hata);
    process.exit(1);
  }
}

if (process.argv[1] && yolEsit(path.resolve(process.argv[1]), fileURLToPath(import.meta.url))) ana();
