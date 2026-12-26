import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export const RUNTIME_MANIFEST_GORELI = 'kayit/araclar-tr-runtime.json';

// Çalışma zamanı kopyası yalnız kancaların ve ölçümün kullandığı betikleri taşır; proje bölümü altyapısı (katalog, paketler, bölüm kayıt defteri) `agents-tr proje` ile paket içerisinden okunur.
const TEK_DOSYALAR = Object.freeze([
  ['araclar/olcum.mjs', 'olcum.mjs'],
  ['araclar/temizle.mjs', 'temizle.mjs'],
  ['araclar/kapanis-denetle.mjs', 'kapanis-denetle.mjs'],
  ['araclar/serena-proje.mjs', 'serena-proje.mjs'],
  ['araclar/beceri-uyarla.mjs', 'beceri-uyarla.mjs'],
  ['araclar/surum.mjs', 'surum.mjs'],
  ['01-yuklenecekler/arac-talimati.md', 'yerel/arac-talimati.md']
]);

const DIZINLER = Object.freeze([
  ['araclar/tarayici', 'tarayici'],
  ['araclar/yerel', 'yerel']
]);

function yolGuvenliMi(kok, goreli) {
  if (typeof goreli !== 'string' || !goreli || path.isAbsolute(goreli)) return false;
  const parcalar = goreli.split(/[\\/]+/);
  if (parcalar.some((p) => p === '..' || p === '.' || p === '')) return false;
  const cozum = path.resolve(kok, goreli);
  const kokCozum = path.resolve(kok);
  return cozum === kokCozum || cozum.startsWith(kokCozum + path.sep);
}

function dizinDosyalari(depo, kaynakGoreli, hedefGoreli) {
  const kaynakDizin = path.join(depo, kaynakGoreli);
  if (!fs.existsSync(kaynakDizin)) throw new Error('Runtime kaynağı bulunamadı: ' + kaynakDizin);
  const sonuc = [];
  const gez = (dizin) => {
    for (const ad of fs.readdirSync(dizin).sort()) {
      const tam = path.join(dizin, ad);
      const bilgi = fs.lstatSync(tam);
      if (bilgi.isDirectory()) gez(tam);
      else if (bilgi.isFile()) {
        const alt = path.relative(kaynakDizin, tam).split(path.sep).join('/');
        sonuc.push({
          kaynak: tam,
          kaynakGoreli: kaynakGoreli + '/' + alt,
          hedefGoreli: hedefGoreli + '/' + alt
        });
      }
    }
  };
  gez(kaynakDizin);
  return sonuc;
}

export function runtimeDosyalari(depo) {
  const kok = path.resolve(depo);
  if (!fs.existsSync(kok) || !fs.statSync(kok).isDirectory()) throw new Error('Kaynak depo bulunamadı: ' + kok);
  const liste = [];
  for (const [kaynakGoreli, hedefGoreli] of TEK_DOSYALAR) {
    const kaynak = path.join(kok, ...kaynakGoreli.split('/'));
    if (!fs.existsSync(kaynak)) throw new Error('Runtime kaynağı bulunamadı: ' + kaynak);
    liste.push({ kaynak, kaynakGoreli, hedefGoreli });
  }
  for (const [kaynakGoreli, hedefGoreli] of DIZINLER) {
    for (const parca of dizinDosyalari(kok, kaynakGoreli, hedefGoreli)) liste.push(parca);
  }
  return liste.sort((a, b) => a.hedefGoreli.localeCompare(b.hedefGoreli));
}

export function runtimeDosyalariKok(depo, kok) {
  return runtimeDosyalari(depo).map((oge) => ({ ...oge, hedef: path.join(kok, ...oge.hedefGoreli.split('/')) }));
}

function manifestOku(kok) {
  const yol = path.join(kok, ...RUNTIME_MANIFEST_GORELI.split('/'));
  if (!fs.existsSync(yol)) return { dosyalar: [], surum: '' };
  try {
    const veri = JSON.parse(fs.readFileSync(yol, 'utf8'));
    const dosyalar = Array.isArray(veri.dosyalar) ? veri.dosyalar.filter((d) => yolGuvenliMi(kok, d)) : [];
    return { dosyalar: [...new Set(dosyalar)], surum: typeof veri.surum === 'string' ? veri.surum : '' };
  } catch {
    return { dosyalar: [], surum: '' };
  }
}

function dosyaHash(yol) {
  const icerik = fs.readFileSync(yol);
  const ozet = createHash('sha256');
  ozet.update(icerik);
  return ozet.digest('hex');
}

export function runtimeDurumu({ depo, kok }) {
  const dosyalar = runtimeDosyalariKok(depo, kok);
  const mevcut = new Set(dosyalar.map((d) => d.hedefGoreli));
  const onceki = manifestOku(kok);
  const eklenecek = [];
  const guncellenecek = [];
  const ayni = [];
  for (const oge of dosyalar) {
    if (!fs.existsSync(oge.hedef)) eklenecek.push(oge.hedefGoreli);
    else if (dosyaHash(oge.kaynak) !== dosyaHash(oge.hedef)) guncellenecek.push(oge.hedefGoreli);
    else ayni.push(oge.hedefGoreli);
  }
  const silinecek = onceki.dosyalar.filter((goreli) => !mevcut.has(goreli) && fs.existsSync(path.join(kok, ...goreli.split('/'))));
  return { eklenecek, guncellenecek, ayni, silinecek, onceki };
}

function atomikKopyala(kaynak, hedef) {
  fs.mkdirSync(path.dirname(hedef), { recursive: true });
  const gecici = hedef + '.tmp-cli-' + process.pid;
  try {
    fs.copyFileSync(kaynak, gecici);
    const bilgi = fs.statSync(kaynak);
    try { fs.chmodSync(gecici, bilgi.mode & 0o777); } catch { /* Windows izinlerini yok sayar */ }
    fs.renameSync(gecici, hedef);
  } catch (hata) {
    try { fs.rmSync(gecici, { force: true }); } catch { /* geçici dosya kalıksa da asıl hata bildirilir */ }
    throw new Error('Runtime dosyası yazılamadı: ' + hedef + ' (' + (hata instanceof Error ? hata.message : String(hata)) + ')');
  }
}

export function runtimeUygula({ depo, kok, surum = '', kuruCalisma = false }) {
  const durum = runtimeDurumu({ depo, kok });
  const sonuc = {
    eklenen: durum.eklenecek.length,
    guncellenen: durum.guncellenecek.length,
    silinen: durum.silinecek.length,
    ayni: durum.ayni.length,
    kuruCalisma
  };
  if (kuruCalisma) return sonuc;
  fs.mkdirSync(kok, { recursive: true });
  const dosyalar = runtimeDosyalariKok(depo, kok);
  for (const oge of dosyalar) {
    if (!durum.eklenecek.includes(oge.hedefGoreli) && !durum.guncellenecek.includes(oge.hedefGoreli)) continue;
    atomikKopyala(oge.kaynak, oge.hedef);
  }
  for (const goreli of durum.silinecek) {
    if (!yolGuvenliMi(kok, goreli)) continue;
    fs.rmSync(path.join(kok, ...goreli.split('/')), { force: true });
  }
  const manifest = { surum, dosyalar: dosyalar.map((d) => d.hedefGoreli).sort() };
  const manifestYolu = path.join(kok, ...RUNTIME_MANIFEST_GORELI.split('/'));
  fs.mkdirSync(path.dirname(manifestYolu), { recursive: true });
  fs.writeFileSync(manifestYolu, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return sonuc;
}

export function manifestYolu(kok) {
  return path.join(kok, ...RUNTIME_MANIFEST_GORELI.split('/'));
}
