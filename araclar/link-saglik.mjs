import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
const ZAMAN_ASIMI_MS = 20000;
const ESZAMANLILIK = 6;
const URL_DESENI = /https?:\/\/[^\s)\]`]+/g;
const GITHUB_DESENI = /^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\/(blob|tree)\/([^/]+)\/(.+))?\/?$/;
// Bot korumalı ya da kimlik isteren yanıtlar "doğrulanamadı" sayılır; yalnız gerçek kayıp ve sunucu hataları hatalıdır.
const UYARI_DURUMLARI = new Set([401, 403, 405, 406, 418, 429, 999]);
const KULLANICI_AGENT = 'Mozilla/5.0 (compatible; agents-tr-link-check/1.0; +https://github.com/spgroupenerji/agents-tr)';
const ANAHTAR = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '';
const BASLIKLAR = { 'User-Agent': KULLANICI_AGENT, Accept: 'application/vnd.github+json, text/html;q=0.9, */*;q=0.5', ...(ANAHTAR ? { Authorization: 'Bearer ' + ANAHTAR } : {}) };

function katalogBaglantilari() {
  return readdirSync(KOK)
    .filter((ad) => /^\d{2}-/.test(ad))
    .flatMap((dizin) => {
      const yol = join(KOK, dizin, 'linkler.md');
      return existsSync(yol) ? [...readFileSync(yol, 'utf8').matchAll(URL_DESENI)].map((m) => ({ dizin, url: m[0] })) : [];
    });
}

// GitHub depo ve yol adresleri HTML yerine kimlik doğrulamalı API'den sorulur; HTML isteği hız sınırına takılabilir.
function apiAdresi(url) {
  const m = url.match(GITHUB_DESENI);
  if (!m) return '';
  const repo = 'https://api.github.com/repos/' + m[1] + '/' + m[2];
  return m[3] ? repo + '/contents/' + m[5] + '?ref=' + m[4] : repo;
}

async function sorgula(url) {
  try {
    const yanit = await fetch(apiAdresi(url) || url, { headers: BASLIKLAR, redirect: 'follow', signal: AbortSignal.timeout(ZAMAN_ASIMI_MS) });
    await yanit.body?.cancel();
    return yanit.status;
  } catch (e) {
    return e.name === 'TimeoutError' ? 'zaman aşımı' : 'ağ hatası (' + (e.cause?.code || e.message) + ')';
  }
}

async function havuz(isler, eszamanlilik) {
  const sonuc = new Array(isler.length);
  let siradaki = 0;
  await Promise.all(Array.from({ length: eszamanlilik }, async () => {
    while (siradaki < isler.length) {
      const i = siradaki++;
      sonuc[i] = await isler[i]();
    }
  }));
  return sonuc;
}

const baglantilar = katalogBaglantilari();
const sonuclar = await havuz(baglantilar.map((b) => async () => ({ ...b, sonuc: await sorgula(b.url) })), ESZAMANLILIK);
const saglam = sonuclar.filter((s) => typeof s.sonuc === 'number' && s.sonuc < 400);
const uyari = sonuclar.filter((s) => !saglam.includes(s) && (typeof s.sonuc !== 'number' || UYARI_DURUMLARI.has(s.sonuc)));
const hata = sonuclar.filter((s) => !saglam.includes(s) && !uyari.includes(s));

console.log('Bağlantı sağlığı: ' + baglantilar.length + ' adres | sağlam ' + saglam.length + ' | doğrulanamadı ' + uyari.length + ' | hatalı ' + hata.length);
for (const s of hata) console.log('HATA  ' + s.sonuc + '  ' + s.dizin + '  ' + s.url);
for (const s of uyari) console.log('UYARI ' + s.sonuc + '  ' + s.dizin + '  ' + s.url);
if (hata.length) {
  console.error('Hatalı bağlantı var: katalog dosyalarını düzeltin.');
  process.exit(1);
}
