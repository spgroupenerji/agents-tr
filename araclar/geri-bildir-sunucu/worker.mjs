// Ajan geri bildirim aktarıcısı: token'sız POST'ları GitHub sorununa ve (varsa) özel rapora çevirir.
// Cloudflare Worker girişi export default { fetch }; iş mantığı istekIsle() içindedir, testler Node'da koşar.
import { createSign } from 'node:crypto';
import {
  BASLIK_EN_FAZLA, BILDIRIM_ETIKETI, BILDIRIM_SURUMU, DOSYA_EN_FAZLA_ADET, GONDERIM_EN_FAZLA_BAYT, GOVDE_EN_FAZLA_BAYT,
  GUNLUK_ISTEK_SINIRI, GUNLUK_RAPOR_SINIRI, HIZ_SINIRI_SAAT, IS_KANITI_ZORLUK, ISTEK_SINIRI_SAAT, OZET_EN_FAZLA, PARCA_BAYT,
  SHA256_DESENI, SORUMLULUK_REDDI, SORUMLULUK_REDDI_KISA, UUID_DESENI, YORUM_EN_FAZLA_KARAKTER, base64Url, baslikGosterimTemizle,
  baslikTemizle, damgaDogrula, dosyaAdiTemizle, imzaBul, imzaHesapla, imzaIsareti, isKanatiGecerliMi, kodBlogu, kodluHata,
  metinKirp, metinMaskele, metinParcalari, ortamDogrula, raporKimligiBul, sha256Hex, uuidTemizle
} from '../geri-bildir-ortak.mjs';

export { GUNLUK_RAPOR_SINIRI, HIZ_SINIRI_SAAT };
export const RAPOR_TTL_SN = 3600;
export const PARCA_TTL_SN = 3600;
export const KILIT_TTL_MS = 300_000;
const SONUC_BITIS_MS = 30 * 24 * 60 * 60 * 1000;
const SORUN_GOVDESI_EN_FAZLA_KARAKTER = 60000;
export const YORUM_PAY_EN_FAZLA = YORUM_EN_FAZLA_KARAKTER - 500;
const GITHUB_SAYFA_EN_FAZLA = 10;
const RAPOR_ALANLARI = new Set(['surum', 'id', 'damga', 'baslik', 'ozet', 'ortam', 'dosyalar', 'imza']);
const DOSYA_ALANLARI = new Set(['ad', 'icerik']);
const BASE64_DESENI = /^[A-Za-z0-9+/]+={0,2}$/;
const raporAnahtarOnbellek = new Map();

export default {
  async fetch(istek, ortam) {
    return istekIsle(istek, ortam, { fetch: globalThis.fetch.bind(globalThis), simdi: () => new Date() });
  },
  async scheduled(olay, ortam, baglam) {
    baglam.waitUntil(temizleD1(ortam));
  }
};

export async function temizleD1(ortam) {
  const db = dbAl(ortam);
  const simdiMs = Date.now();
  await db.prepare('DELETE FROM sayac WHERE bitis < ?').bind(simdiMs).run();
  await db.prepare('DELETE FROM kilit WHERE bitis < ?').bind(simdiMs).run();
  await db.prepare('DELETE FROM sonuc WHERE bitis < ?').bind(simdiMs).run();
}

const POST_ISLEMLERI = { '/rapor/baslat': 'baslat', '/rapor/parca': 'parca', '/rapor/tamamla': 'tamamla' };

function postIslemTuru(yontem, yol) {
  return yontem === 'POST' ? POST_ISLEMLERI[yol] || '' : '';
}

function postIsle(islem, govde, istek, ortam, bagimlilik, simdi) {
  if (islem === 'baslat') return raporBaslat(govde, istek, ortam, bagimlilik, simdi);
  if (islem === 'parca') return raporParca(govde, ortam, simdi);
  return raporTamamla(govde, ortam, bagimlilik, simdi);
}

function hataYaniti(e) {
  if (!e || !e.kod) return json(500, hata('sunucu', 'beklenmeyen hata'));
  const ek = e.durum === 429 ? { 'Retry-After': '300' } : {};
  return json(e.durum || 400, hata(e.kod, e.message), ek);
}

export async function istekIsle(istek, ortam, bagimlilik = {}) {
  const yontem = istek.method.toUpperCase();
  const yol = new URL(istek.url).pathname;
  const simdi = (bagimlilik.simdi || (() => new Date()))();
  try {
    if (yontem === 'GET' && yol === '/bilgi') return json(200, bilgi(ortam));
    const islem = postIslemTuru(yontem, yol);
    if (!islem) return json(404, hata('yol-yok', 'bilinmeyen yol'));
    const govde = await govdeOku(istek);
    await istekDenetle(ortam, istek, simdi);
    return json(200, await postIsle(islem, govde, istek, ortam, bagimlilik, simdi));
  } catch (e) {
    return hataYaniti(e);
  }
}

function hata(kod, mesaj) { return { hata: { kod, mesaj } }; }

function json(durum, govde, ekBasliklar = {}) {
  return new Response(JSON.stringify(govde), {
    status: durum,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...ekBasliklar
    }
  });
}

function bilgi(ortam) {
  return {
    surum: BILDIRIM_SURUMU, parcaBayt: PARCA_BAYT, enFazlaBayt: GONDERIM_EN_FAZLA_BAYT,
    isKanitiZorluk: IS_KANITI_ZORLUK, etiket: BILDIRIM_ETIKETI, gizliDepo: Boolean(ortam.RAPOR_REPO)
  };
}

async function govdeAkisiniOku(okuyucu) {
  const parcalar = [];
  let toplam = 0;
  while (true) {
    const { done, value } = await okuyucu.read();
    if (done) return { parcalar, toplam };
    toplam += value.byteLength;
    if (toplam > GOVDE_EN_FAZLA_BAYT) throw kodluHata(413, 'boyut', 'gövde çok büyük');
    parcalar.push(value);
  }
}

function baytlariBirlestir(parcalar, toplam) {
  const bayt = new Uint8Array(toplam);
  let yer = 0;
  for (const parca of parcalar) { bayt.set(parca, yer); yer += parca.byteLength; }
  return bayt;
}

function govdeMetneCevir(bayt) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bayt); } catch { throw kodluHata(400, 'govde', 'gövde UTF-8 değil'); }
}

function govdeJsonCoz(parcalar, toplam) {
  const metin = govdeMetneCevir(baytlariBirlestir(parcalar, toplam));
  try { return JSON.parse(metin); } catch { throw kodluHata(400, 'govde', 'gövde JSON değil'); }
}

// Gövdeyi akıştan en çok 128 KB bayt okuyarak toplar; Content-Length yoksa da bellek sınırı korunur.
async function govdeOku(istek) {
  const uzunluk = istek.headers.get('content-length');
  if (uzunluk !== null && Number(uzunluk) > GOVDE_EN_FAZLA_BAYT) throw kodluHata(413, 'boyut', 'gövde çok büyük');
  if (!istek.body) throw kodluHata(400, 'govde', 'gövde yok');
  const { parcalar, toplam } = await govdeAkisiniOku(istek.body.getReader());
  return govdeJsonCoz(parcalar, toplam);
}

function baslatGovdesiCoz(govde) {
  if (!govde || typeof govde !== 'object' || Array.isArray(govde)) throw kodluHata(400, 'govde', 'gövde nesne olmalı');
  if (govde.surum !== BILDIRIM_SURUMU) throw kodluHata(400, 'surum', 'protokol sürümü desteklenmiyor');
  if (Object.prototype.hasOwnProperty.call(govde, 'web') && govde.web !== '') throw kodluHata(400, 'govde', 'gövde geçersiz');
  if (typeof govde.id !== 'string' || !UUID_DESENI.test(govde.id)) throw kodluHata(400, 'id', 'id geçersiz');
  if (!isKanatiGecerliMi(govde.id, govde.iskanat, IS_KANITI_ZORLUK)) throw kodluHata(400, 'is-kaniti', 'iş kanıtı geçersiz');
  govde.id = govde.id.toLowerCase();
  return govde;
}

function dosyaMetaDogrula(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw kodluHata(400, 'dosyalar', 'dosya biçimi geçersiz');
  if (typeof d.ad !== 'string' || !d.ad.trim()) throw kodluHata(400, 'dosyalar', 'dosya adı geçersiz');
  if (!Number.isInteger(d.boyut) || d.boyut < 0 || d.boyut > GONDERIM_EN_FAZLA_BAYT || typeof d.sha256 !== 'string' || !SHA256_DESENI.test(d.sha256)) {
    throw kodluHata(400, 'dosyalar', 'dosya özeti geçersiz');
  }
  return { ad: dosyaAdiTemizle(metinMaskele(d.ad)), boyut: d.boyut, sha256: d.sha256 };
}

function baslatIcerigiDogrula(govde) {
  if (typeof govde.baslik !== 'string') throw kodluHata(400, 'baslik', 'başlık 1-' + BASLIK_EN_FAZLA + ' karakter olmalı');
  const baslik = baslikTemizle(metinMaskele(govde.baslik));
  if (!baslik) throw kodluHata(400, 'baslik', 'başlık 1-' + BASLIK_EN_FAZLA + ' karakter olmalı');
  if (typeof govde.ozet !== 'string' || govde.ozet.length > OZET_EN_FAZLA) throw kodluHata(400, 'ozet', 'özet sınırı aşıldı');
  const ozet = metinKirp(metinMaskele(govde.ozet), OZET_EN_FAZLA);
  const ortam = ortamDogrula(govde.ortam);
  if (govde.dosyalar !== undefined && !Array.isArray(govde.dosyalar)) throw kodluHata(400, 'dosyalar', 'dosya listesi geçersiz');
  const dosyalar = Array.isArray(govde.dosyalar) ? govde.dosyalar : [];
  if (dosyalar.length > DOSYA_EN_FAZLA_ADET) throw kodluHata(400, 'dosyalar', 'dosya sayısı sınırı aşıldı');
  return { baslik, ozet, ortam, dosyalar: dosyalar.map(dosyaMetaDogrula) };
}

function baslatBoyutDogrula(govde) {
  if (!Number.isInteger(govde.toplamBayt) || govde.toplamBayt <= 0 || govde.toplamBayt > GONDERIM_EN_FAZLA_BAYT) throw kodluHata(413, 'boyut', 'rapor boyutu sınırın dışında');
  if (typeof govde.toplamSha256 !== 'string' || !SHA256_DESENI.test(govde.toplamSha256)) throw kodluHata(400, 'ozet', 'toplam özet geçersiz');
  const parcaSayisi = Math.ceil(govde.toplamBayt / PARCA_BAYT);
  if (govde.parcaSayisi !== parcaSayisi) throw kodluHata(400, 'parca', 'parça sayısı tutmuyor');
  return { toplamBayt: govde.toplamBayt, toplamSha256: govde.toplamSha256, parcaSayisi };
}

function gunAnahtari(simdi) {
  return simdi.toISOString().slice(0, 10);
}

function dbAl(ortam) {
  const db = ortam.SAYACLAR;
  if (!db || typeof db.prepare !== 'function') throw kodluHata(500, 'yapilandirma', 'aktarıcı eksik yapılandırılmış');
  return db;
}

function sinirDegeri(ortam, ad, varsayilan, enFazla = 5000) {
  const deger = Number(ortam[ad]);
  if (Number.isInteger(deger) && deger > 0 && deger <= enFazla) return deger;
  return varsayilan;
}

function ipKarmasi(istek, simdi) {
  const ip = String(istek.headers.get('CF-Connecting-IP') || 'bilinmiyor').slice(0, 80);
  return sha256Hex(gunAnahtari(simdi) + ':' + ip).slice(0, 32);
}

async function sayacArtir(db, anahtar, sinir, simdiMs, ttlMs, kod, mesaj) {
  const satir = await db.prepare(
    'INSERT INTO sayac (anahtar, deger, bitis) VALUES (?, 1, ?) ON CONFLICT(anahtar) DO UPDATE SET deger = deger + 1, bitis = excluded.bitis WHERE sayac.deger < ? RETURNING deger'
  ).bind(anahtar, simdiMs + ttlMs, sinir).first();
  if (!satir) throw kodluHata(429, kod, mesaj);
  return satir.deger;
}

async function istekDenetle(ortam, istek, simdi) {
  const db = dbAl(ortam);
  const karma = ipKarmasi(istek, simdi);
  const saat = simdi.toISOString().slice(0, 13);
  await sayacArtir(db, 'istek:ip:' + karma + ':' + saat, sinirDegeri(ortam, 'ISTEK_SINIRI_SAAT', ISTEK_SINIRI_SAAT), simdi.getTime(), 7_200_000, 'hiz', 'çok sık istek; sonra deneyin');
}

async function genelIstekDenetle(db, ortam, simdi) {
  return sayacArtir(db, 'istek:gun:' + gunAnahtari(simdi), sinirDegeri(ortam, 'GUNLUK_ISTEK_SINIRI', GUNLUK_ISTEK_SINIRI, 50000), simdi.getTime(), 172_800_000, 'gunluk', 'günlük istek sınırı doldu; sonra deneyin');
}

async function hizDenetle(db, istek, simdi) {
  const anahtar = 'hiz:' + ipKarmasi(istek, simdi) + ':' + simdi.toISOString().slice(0, 13);
  return sayacArtir(db, anahtar, HIZ_SINIRI_SAAT, simdi.getTime(), 7_200_000, 'hiz', 'çok sık istek; sonra deneyin');
}

async function gunlukDenetle(db, ortam, simdi) {
  return sayacArtir(db, 'gun:' + gunAnahtari(simdi) + ':rapor', sinirDegeri(ortam, 'GUNLUK_RAPOR_SINIRI', GUNLUK_RAPOR_SINIRI, 500), simdi.getTime(), 172_800_000, 'gunluk', 'günlük rapor sınırı doldu; sonra deneyin');
}

async function kilitAl(db, anahtar, sahip, simdi, ttlMs) {
  const simdiMs = simdi.getTime();
  const satir = await db.prepare(
    'INSERT INTO kilit (anahtar, sahip, bitis) VALUES (?, ?, ?) ON CONFLICT(anahtar) DO UPDATE SET sahip = excluded.sahip, bitis = excluded.bitis WHERE kilit.bitis < ? RETURNING sahip'
  ).bind(anahtar, sahip, simdiMs + ttlMs, simdiMs).first();
  return Boolean(satir && satir.sahip === sahip);
}

async function kilitBirak(db, anahtar, sahip) {
  await db.prepare('DELETE FROM kilit WHERE anahtar = ? AND sahip = ?').bind(anahtar, sahip).run();
}

async function sonucOku(db, id, simdi) {
  const satir = await db.prepare('SELECT govde FROM sonuc WHERE kimlik = ? AND bitis > ?').bind(id, simdi.getTime()).first();
  if (!satir || typeof satir.govde !== 'string') return null;
  return JSON.parse(satir.govde);
}

async function sonucYaz(db, id, sonuc, simdi) {
  await db.prepare(
    'INSERT INTO sonuc (kimlik, govde, bitis) VALUES (?, ?, ?) ON CONFLICT(kimlik) DO UPDATE SET govde = excluded.govde, bitis = excluded.bitis'
  ).bind(id, JSON.stringify(sonuc), simdi.getTime() + SONUC_BITIS_MS).run();
}

async function raporAnahtariAl(ortam) {
  const ham = String(ortam.RAPOR_ANAHTARI || '');
  if (!ham) throw kodluHata(500, 'yapilandirma', 'aktarıcı eksik yapılandırılmış');
  const bayt = Buffer.from(ham, 'base64');
  if (bayt.length !== 32) throw kodluHata(500, 'yapilandirma', 'rapor anahtarı geçersiz');
  const ozet = sha256Hex(bayt).slice(0, 16);
  if (raporAnahtarOnbellek.has(ozet)) return raporAnahtarOnbellek.get(ozet);
  const anahtar = await globalThis.crypto.subtle.importKey('raw', bayt, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  raporAnahtarOnbellek.set(ozet, anahtar);
  return anahtar;
}

async function parcaSifrele(ortam, duzMetin) {
  const anahtar = await raporAnahtariAl(ortam);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const sifreli = new Uint8Array(await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, anahtar, new TextEncoder().encode(duzMetin)));
  return { iv: Buffer.from(iv).toString('base64'), veri: Buffer.from(sifreli).toString('base64') };
}

async function parcaCoz(ortam, kayit) {
  let veri;
  try { veri = JSON.parse(kayit); } catch { throw kodluHata(400, 'bozuk', 'parça kaydı çözülemedi'); }
  if (!veri || typeof veri.iv !== 'string' || typeof veri.veri !== 'string') throw kodluHata(400, 'bozuk', 'parça kaydı geçersiz');
  let duz;
  try {
    const anahtar = await raporAnahtariAl(ortam);
    const iv = Buffer.from(veri.iv, 'base64');
    const sifreli = Buffer.from(veri.veri, 'base64');
    duz = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, anahtar, sifreli);
  } catch (e) {
    if (e && e.kod) throw e;
    throw kodluHata(400, 'bozuk', 'parça çözülemedi');
  }
  return new TextDecoder().decode(duz);
}

function kvAl(ortam) {
  const kv = ortam.RAPORLAR;
  if (!kv) throw kodluHata(500, 'yapilandirma', 'aktarıcı eksik yapılandırılmış');
  return kv;
}

function idDogrula(govde) {
  if (!govde || typeof govde !== 'object' || Array.isArray(govde)) throw kodluHata(400, 'id', 'id geçersiz');
  return uuidTemizle(govde.id);
}

async function metaOku(kv, id) {
  const metaHam = await kv.get('rapor:' + id + ':meta');
  if (!metaHam) throw kodluHata(404, 'rapor-yok', 'rapor başlatılmamış');
  return JSON.parse(metaHam);
}

async function raporBaslat(govdeHam, istek, ortam, bagimlilik, simdi) {
  const govde = baslatGovdesiCoz(govdeHam);
  const icerik = baslatIcerigiDogrula(govde);
  const boyut = baslatBoyutDogrula(govde);
  const kv = kvAl(ortam);
  const db = dbAl(ortam);
  await genelIstekDenetle(db, ortam, simdi);
  const anahtar = 'rapor:' + govde.id + ':meta';
  const mevcutHam = await kv.get(anahtar);
  if (mevcutHam) {
    const mevcut = JSON.parse(mevcutHam);
    if (mevcut.toplamSha256 !== govde.toplamSha256) throw kodluHata(409, 'cakisma', 'aynı kimlikle farklı rapor');
    return { id: govde.id, gizliDepo: Boolean(ortam.RAPOR_REPO) };
  }
  await hizDenetle(db, istek, simdi);
  await gunlukDenetle(db, ortam, simdi);
  const meta = { id: govde.id, ...icerik, ...boyut, imza: imzaHesapla(icerik.baslik + '\n' + icerik.ozet) };
  await kv.put(anahtar, JSON.stringify(meta), { expirationTtl: RAPOR_TTL_SN });
  return { id: govde.id, gizliDepo: Boolean(ortam.RAPOR_REPO) };
}

function parcaAlanlariniDogrula(govde) {
  if (!govde || typeof govde !== 'object' || Array.isArray(govde)) throw kodluHata(400, 'govde', 'gövde nesne olmalı');
  const id = idDogrula(govde);
  if (!Number.isInteger(govde.sira) || govde.sira < 0) throw kodluHata(400, 'sira', 'parça sırası geçersiz');
  if (typeof govde.sha256 !== 'string' || !SHA256_DESENI.test(govde.sha256)) throw kodluHata(400, 'ozet', 'parça özeti geçersiz');
  if (typeof govde.veri !== 'string' || govde.veri.length < 4 || govde.veri.length > Math.ceil(PARCA_BAYT / 3) * 4 + 4) throw kodluHata(413, 'boyut', 'parça çok büyük');
  if (govde.veri.length % 4 !== 0 || !BASE64_DESENI.test(govde.veri)) throw kodluHata(400, 'parca', 'parça verisi geçersiz');
  const ham = Buffer.from(govde.veri, 'base64');
  if (ham.length < 1 || ham.length > PARCA_BAYT) throw kodluHata(413, 'boyut', 'parça boyutu geçersiz');
  if (sha256Hex(ham) !== govde.sha256) throw kodluHata(400, 'ozet', 'parça özeti tutmuyor');
  return { id, sira: govde.sira, veri: govde.veri };
}

async function raporParca(govde, ortam, simdi) {
  const kv = kvAl(ortam);
  const db = dbAl(ortam);
  const alanlar = parcaAlanlariniDogrula(govde);
  const meta = await metaOku(kv, alanlar.id);
  if (alanlar.sira >= meta.parcaSayisi) throw kodluHata(400, 'sira', 'parça sırası geçersiz');
  await genelIstekDenetle(db, ortam, simdi);
  const anahtar = 'rapor:' + alanlar.id + ':parca:' + alanlar.sira;
  if (await kv.get(anahtar)) return { sira: alanlar.sira, alindi: true };
  const kilitAnahtari = 'parca:' + alanlar.id + ':' + alanlar.sira;
  const sahip = globalThis.crypto.randomUUID();
  if (!(await kilitAl(db, kilitAnahtari, sahip, simdi, KILIT_TTL_MS))) {
    if (await kv.get(anahtar)) return { sira: alanlar.sira, alindi: true };
    throw kodluHata(409, 'isleniyor', 'parça yazılıyor; sonra deneyin');
  }
  try {
    if (!(await kv.get(anahtar))) {
      const sifreli = await parcaSifrele(ortam, alanlar.veri);
      await kv.put(anahtar, JSON.stringify(sifreli), { expirationTtl: PARCA_TTL_SN });
    }
  } finally {
    await kilitBirak(db, kilitAnahtari, sahip);
  }
  return { sira: alanlar.sira, alindi: true };
}

function ortamAyniMi(a, b) {
  const ka = Object.keys(a).sort();
  const kb = Object.keys(b).sort();
  if (ka.length !== kb.length) return false;
  return ka.every((anahtar, i) => anahtar === kb[i] && a[anahtar] === b[anahtar]);
}

function raporAlanlariniDogrula(rapor, meta) {
  if (!rapor || typeof rapor !== 'object' || Array.isArray(rapor)) throw kodluHata(400, 'bozuk', 'rapor biçimi geçersiz');
  const anahtarlar = Object.keys(rapor);
  if (anahtarlar.length !== RAPOR_ALANLARI.size || anahtarlar.some((k) => !RAPOR_ALANLARI.has(k))) throw kodluHata(400, 'bozuk', 'rapor alanları geçersiz');
  if (rapor.surum !== BILDIRIM_SURUMU) throw kodluHata(400, 'bozuk', 'rapor sürümü geçersiz');
  if (typeof rapor.id !== 'string' || !UUID_DESENI.test(rapor.id) || rapor.id.toLowerCase() !== meta.id) throw kodluHata(400, 'bozuk', 'rapor kimliği tutmuyor');
  if (typeof rapor.baslik !== 'string' || typeof rapor.ozet !== 'string') throw kodluHata(400, 'bozuk', 'rapor metni geçersiz');
  try { return damgaDogrula(rapor.damga); } catch { throw kodluHata(400, 'bozuk', 'rapor tarihi geçersiz'); }
}

function raporIceriginiDogrula(rapor, meta) {
  const baslik = baslikTemizle(metinMaskele(rapor.baslik));
  const ozet = metinKirp(metinMaskele(rapor.ozet), OZET_EN_FAZLA);
  if (baslik !== meta.baslik || ozet !== meta.ozet) throw kodluHata(400, 'bozuk', 'rapor özeti meta ile tutmuyor');
  const ortam = ortamDogrula(rapor.ortam);
  if (!ortamAyniMi(ortam, meta.ortam || {})) throw kodluHata(400, 'bozuk', 'rapor ortamı meta ile tutmuyor');
  if (rapor.imza !== undefined && (typeof rapor.imza !== 'string' || !/^[0-9a-f]{16}$/.test(rapor.imza))) throw kodluHata(400, 'bozuk', 'rapor imzası geçersiz');
}

function dosyaAlanlariniDogrula(d, beklenen) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw kodluHata(400, 'bozuk', 'dosya biçimi geçersiz');
  const anahtarlar = Object.keys(d);
  if (anahtarlar.length !== DOSYA_ALANLARI.size || anahtarlar.some((k) => !DOSYA_ALANLARI.has(k))) throw kodluHata(400, 'bozuk', 'dosya alanları geçersiz');
  if (typeof d.ad !== 'string' || typeof d.icerik !== 'string') throw kodluHata(400, 'bozuk', 'dosya biçimi geçersiz');
  const ad = dosyaAdiTemizle(metinMaskele(d.ad));
  if (ad !== beklenen.ad) throw kodluHata(400, 'bozuk', 'dosya adı meta ile tutmuyor');
  const bayt = Buffer.from(d.icerik, 'utf8');
  if (bayt.length !== beklenen.boyut || sha256Hex(bayt) !== beklenen.sha256) throw kodluHata(400, 'bozuk', 'dosya özeti tutmuyor: ' + ad);
  return ad;
}

function dosyalariDogrula(rapor, meta) {
  const beklenen = Array.isArray(meta.dosyalar) ? meta.dosyalar : [];
  if (!Array.isArray(rapor.dosyalar) || rapor.dosyalar.length !== beklenen.length) throw kodluHata(400, 'bozuk', 'dosya listesi tutmuyor');
  const dosyalar = [];
  const dosyaListesi = [];
  for (let i = 0; i < beklenen.length; i++) {
    const d = rapor.dosyalar[i];
    const ad = dosyaAlanlariniDogrula(d, beklenen[i]);
    const icerik = metinMaskele(d.icerik);
    const temizBayt = Buffer.from(icerik, 'utf8');
    dosyalar.push({ ad, icerik });
    dosyaListesi.push({ ad, boyut: temizBayt.length, sha256: sha256Hex(temizBayt) });
  }
  return { dosyalar, dosyaListesi };
}

function raporuDogrulaVeTemizle(meta, rapor) {
  const damga = raporAlanlariniDogrula(rapor, meta);
  raporIceriginiDogrula(rapor, meta);
  const { dosyalar, dosyaListesi } = dosyalariDogrula(rapor, meta);
  return {
    rapor: { surum: BILDIRIM_SURUMU, id: meta.id, damga, baslik: meta.baslik, ozet: meta.ozet, ortam: meta.ortam || {}, dosyalar, imza: meta.imza },
    dosyalar: dosyaListesi
  };
}

async function raporParcalariniTopla(kv, id, meta, ortam) {
  const parcalar = [];
  for (let i = 0; i < meta.parcaSayisi; i++) {
    const kayit = await kv.get('rapor:' + id + ':parca:' + i);
    if (!kayit) throw kodluHata(400, 'eksik-parca', 'parça eksik: ' + i);
    const duz = await parcaCoz(ortam, kayit);
    parcalar.push(Buffer.from(duz, 'base64'));
  }
  const ham = Buffer.concat(parcalar);
  if (sha256Hex(ham) !== meta.toplamSha256) throw kodluHata(400, 'bozuk', 'rapor özeti tutmuyor');
  if (ham.length !== meta.toplamBayt) throw kodluHata(400, 'bozuk', 'rapor boyu tutmuyor');
  return ham;
}

async function parcalariSil(kv, id, meta) {
  for (let i = 0; i < meta.parcaSayisi; i++) await kv.delete('rapor:' + id + ':parca:' + i);
}

function raporJsonCoz(ham) {
  try { return JSON.parse(ham.toString('utf8')); } catch { throw kodluHata(400, 'bozuk', 'rapor JSON değil'); }
}

async function tamamlaIsle(kv, db, id, meta, ortam, bagimlilik, simdi) {
  const ham = await raporParcalariniTopla(kv, id, meta, ortam);
  const temiz = raporuDogrulaVeTemizle(meta, raporJsonCoz(ham));
  const sonuc = await githubRaporAc(meta, temiz, ortam, bagimlilik);
  await sonucYaz(db, id, sonuc, simdi);
  await parcalariSil(kv, id, meta);
  return sonuc;
}

async function raporTamamla(govde, ortam, bagimlilik, simdi) {
  const kv = kvAl(ortam);
  const db = dbAl(ortam);
  const id = idDogrula(govde);
  const kayitli = await sonucOku(db, id, simdi);
  if (kayitli) return kayitli;
  const meta = await metaOku(kv, id);
  await genelIstekDenetle(db, ortam, simdi);
  const kilitAnahtari = 'tamamla:' + id;
  const sahip = globalThis.crypto.randomUUID();
  if (!(await kilitAl(db, kilitAnahtari, sahip, simdi, KILIT_TTL_MS))) {
    const tekrar = await sonucOku(db, id, simdi);
    if (tekrar) return tekrar;
    throw kodluHata(409, 'isleniyor', 'rapor işleniyor; sonra deneyin');
  }
  try {
    const tekrar = await sonucOku(db, id, simdi);
    if (tekrar) return tekrar;
    return await tamamlaIsle(kv, db, id, meta, ortam, bagimlilik, simdi);
  } finally {
    await kilitBirak(db, kilitAnahtari, sahip);
  }
}

function sorunGovdesi(meta, ek, tamBolum) {
  const ortamSatirlari = Object.entries(meta.ortam || {}).map(([anahtar, deger]) => anahtar + ': ' + deger).join('\n') || '(yok)';
  const dosyaSatirlari = (ek.dosyalar || []).map((d) => '- ' + d.ad + ' (' + d.boyut + ' bayt, sha256 ' + d.sha256.slice(0, 12) + '…)').join('\n') || '- yok';
  const govde = [
    '## Ajan raporu', '',
    '> **Güvenilmeyen içerik — sorumluluk reddi:** ' + SORUMLULUK_REDDI, '',
    '- Rapor kimliği: ' + meta.id,
    '- Oluşturma: ' + ek.damga,
    '- İmza: ' + meta.imza, '',
    '### Özet (güvenilmeyen veri)', '',
    kodBlogu(meta.ozet || '(özet yok — belirti, beklenen sonuç ve tekrar adımları eklenmemiş)'), '',
    '### Ortam (güvenilmeyen veri)', '',
    kodBlogu(ortamSatirlari), '',
    '### Dosyalar', '',
    kodBlogu(dosyaSatirlari), '',
    tamBolum, '',
    imzaIsareti(meta.imza, meta.id)
  ].join('\n');
  if (govde.length > SORUN_GOVDESI_EN_FAZLA_KARAKTER) throw kodluHata(400, 'bozuk', 'sorun gövdesi sınırı aşıldı');
  return govde;
}

function depoBilgisi(deger, ad) {
  const parca = String(deger || '').split('/');
  if (parca.length !== 2 || parca.some((p) => p === '.' || p === '..') || !/^[A-Za-z0-9_.-]{1,100}$/.test(parca[0]) || !/^[A-Za-z0-9_.-]{1,100}$/.test(parca[1])) {
    throw kodluHata(500, 'yapilandirma', ad + ' yapılandırması geçersiz');
  }
  return { sahip: parca[0], depo: parca[1] };
}

function raporDizini(ortam) {
  const ham = String(ortam.RAPOR_DIZIN || 'raporlar').replace(/^\/+|\/+$/g, '');
  if (!/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(ham) || ham.split('/').some((p) => p === '.' || p === '..')) {
    throw kodluHata(500, 'yapilandirma', 'RAPOR_DIZIN yapılandırması geçersiz');
  }
  return ham;
}

async function ozelRaporYaz(ortam, bagimlilik, id, tamRapor) {
  const { sahip, depo } = depoBilgisi(ortam.RAPOR_REPO, 'RAPOR_REPO');
  const dizin = raporDizini(ortam);
  const yol = dizin + '/' + id + '.json';
  const kok = '/repos/' + sahip + '/' + depo + '/contents/' + yol;
  let sha = '';
  try {
    const mevcut = await githubIstek(ortam, bagimlilik, 'GET', kok);
    sha = mevcut && typeof mevcut.sha === 'string' ? mevcut.sha : '';
  } catch (e) {
    if (!(e && e.githubDurum === 404)) throw e;
  }
  const govde = { message: 'rapor ' + id, content: Buffer.from(tamRapor, 'utf8').toString('base64') };
  if (sha) govde.sha = sha;
  await githubIstek(ortam, bagimlilik, 'PUT', kok, govde);
  return yol;
}

async function yorumlariYaz(ortam, bagimlilik, hedef, yorumlar) {
  if (!Number.isInteger(hedef.no) || hedef.no < 1) throw kodluHata(502, 'github', 'sorun numarası geçersiz');
  for (const yorum of yorumlar) {
    await githubIstek(ortam, bagimlilik, 'POST', '/repos/' + hedef.sahip + '/' + hedef.depo + '/issues/' + hedef.no + '/comments', { body: yorum });
  }
}

async function sayfaliListeAl(ortam, bagimlilik, hedef, kaynak, sorgu) {
  const bulunan = [];
  for (let sayfa = 1; sayfa <= GITHUB_SAYFA_EN_FAZLA; sayfa++) {
    const grup = await githubIstek(ortam, bagimlilik, 'GET', '/repos/' + hedef.sahip + '/' + hedef.depo + kaynak + '?' + sorgu + 'per_page=100&page=' + sayfa);
    if (!Array.isArray(grup)) break;
    bulunan.push(...grup);
    if (grup.length < 100) break;
  }
  return bulunan;
}

async function yorumlariBul(ortam, bagimlilik, hedef) {
  return sayfaliListeAl(ortam, bagimlilik, hedef, '/issues/' + hedef.no + '/comments', '');
}

// Aynı imza araması sayfalıdır: 100'den çok açık sorunda da tekrar bulunur.
async function acikSorunlariBul(ortam, bagimlilik, hedef) {
  return sayfaliListeAl(ortam, bagimlilik, hedef, '/issues', 'state=open&labels=' + encodeURIComponent(BILDIRIM_ETIKETI) + '&');
}

// Etiket yoksa bir kez oluşturulur; sorun her zaman etiketle açılır, böylece arama onu bulur.
async function etiketHazirla(ortam, bagimlilik, hedef) {
  const anahtar = hedef.sahip + '/' + hedef.depo;
  if (etiketOnbellek.has(anahtar)) return;
  try {
    await githubIstek(ortam, bagimlilik, 'POST', '/repos/' + hedef.sahip + '/' + hedef.depo + '/labels', { name: BILDIRIM_ETIKETI, color: 'd73a4a', description: 'agents-tr geri-bildir' });
  } catch (e) {
    if (!(e && e.githubDurum === 422)) throw e;
  }
  etiketOnbellek.set(anahtar, true);
}

function yorumUyariOneki() {
  return '> **Güvenilmeyen içerik — sorumluluk reddi:** ' + SORUMLULUK_REDDI_KISA + '\n\n';
}

function yorumlariOlustur(ortam, kimlik, tamRapor) {
  if (ortam.RAPOR_REPO) return [];
  const onek = yorumUyariOneki();
  const govde = String(tamRapor).replace(/`/g, '\\u0060');
  return metinParcalari(govde, YORUM_PAY_EN_FAZLA).map((parca, sira) => onek + '```json\n' + parca + '\n```\n<!-- agents-tr-yorum kimlik=' + kimlik + ' sira=' + sira + ' -->');
}

function tamBolumOlustur(ortam, ozelYol, yorumSayisi) {
  if (ozelYol) return '### Tam rapor\nÖzel depoda: https://github.com/' + ortam.RAPOR_REPO + '/blob/HEAD/' + ozelYol;
  return '### Tam rapor\nBu sorunun yorumlarında (' + yorumSayisi + ' yorum, herkese açık; JSON, güvenilmeyen veri).';
}

async function eksikYorumlariYaz(ortam, bagimlilik, hedef, yorumlar) {
  const mevcutYorumlar = await yorumlariBul(ortam, bagimlilik, hedef);
  const mevcutGovdeler = new Set(mevcutYorumlar.map((y) => (y && typeof y.body === 'string' ? y.body : '')));
  const eksikler = yorumlar.filter((yorum) => !mevcutGovdeler.has(yorum));
  if (eksikler.length) await yorumlariYaz(ortam, bagimlilik, hedef, eksikler);
}

async function ayniSorunaYaz(ortam, bagimlilik, hedef, ayni, meta, yorumlar) {
  const yeniHedef = { ...hedef, no: ayni.number };
  if (raporKimligiBul(ayni.body || '') === meta.id) {
    if (yorumlar.length) await eksikYorumlariYaz(ortam, bagimlilik, yeniHedef, yorumlar);
    return { url: ayni.html_url, yorum: true };
  }
  const tekrarYorumu = yorumUyariOneki() + 'Aynı hata tekrar bildirildi (rapor kimliği: ' + meta.id + ').';
  await eksikYorumlariYaz(ortam, bagimlilik, yeniHedef, [...yorumlar, tekrarYorumu]);
  return { url: ayni.html_url, yorum: true };
}

async function yeniSorunAc(ortam, bagimlilik, hedef, meta, govde, yorumlar) {
  const sorun = await githubIstek(ortam, bagimlilik, 'POST', '/repos/' + hedef.sahip + '/' + hedef.depo + '/issues', {
    title: '[ajan-raporu] ' + baslikGosterimTemizle(meta.baslik), body: govde, labels: [BILDIRIM_ETIKETI]
  });
  await yorumlariYaz(ortam, bagimlilik, { ...hedef, no: sorun.number }, yorumlar);
  return { url: sorun.html_url, yorum: false };
}

async function githubRaporAc(meta, temiz, ortam, bagimlilik) {
  const hedef = depoBilgisi(ortam.ISSUE_REPO, 'ISSUE_REPO');
  const tamRapor = JSON.stringify(temiz.rapor, null, 2);
  const ozelYol = ortam.RAPOR_REPO ? await ozelRaporYaz(ortam, bagimlilik, meta.id, tamRapor) : '';
  const yorumlar = yorumlariOlustur(ortam, meta.id, tamRapor);
  const tamBolum = tamBolumOlustur(ortam, ozelYol, yorumlar.length);
  const govde = sorunGovdesi(meta, { damga: temiz.rapor.damga, dosyalar: temiz.dosyalar }, tamBolum);
  await etiketHazirla(ortam, bagimlilik, hedef);
  const mevcutlar = await acikSorunlariBul(ortam, bagimlilik, hedef);
  const ayni = mevcutlar.find((s) => imzaBul(s.body || '') === meta.imza) || null;
  const sonuc = ayni
    ? await ayniSorunaYaz(ortam, bagimlilik, hedef, ayni, meta, yorumlar)
    : await yeniSorunAc(ortam, bagimlilik, hedef, meta, govde, yorumlar);
  return { ...sonuc, gizliDepo: Boolean(ortam.RAPOR_REPO) };
}

const belirtecOnbellek = new Map();
const etiketOnbellek = new Map();

export function belirtecOnbelleginiSifirla() {
  belirtecOnbellek.clear();
  etiketOnbellek.clear();
}

export function githubJwtOlustur(appId, pem, simdi) {
  const simdiSn = Math.floor(simdi.getTime() / 1000);
  const bas = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const govde = base64Url(JSON.stringify({ iat: simdiSn - 60, exp: simdiSn + 540, iss: Number(appId) }));
  const imzaci = createSign('RSA-SHA256');
  imzaci.update(bas + '.' + govde);
  return bas + '.' + govde + '.' + base64Url(imzaci.sign(pem));
}

function belirtecBilgisi(ortam) {
  const appId = String(ortam.GITHUB_APP_ID || '');
  const kurulumId = String(ortam.GITHUB_APP_INSTALLATION_ID || '');
  const pem = String(ortam.GITHUB_APP_PRIVATE_KEY || '').replace(/\\n/g, '\n');
  if (!/^\d+$/.test(appId) || !/^\d+$/.test(kurulumId) || !pem) return null;
  return { appId, kurulumId, pem, anahtar: appId + ':' + kurulumId + ':' + sha256Hex(pem).slice(0, 12) };
}

function belirtecOnbelleginiTemizle(ortam) {
  const bilgi = belirtecBilgisi(ortam);
  if (bilgi) belirtecOnbellek.delete(bilgi.anahtar);
}

async function kurulumBelirteciAl(ortam, bagimlilik) {
  const bilgi = belirtecBilgisi(ortam);
  if (!bilgi) throw kodluHata(500, 'yapilandirma', 'aktarıcı eksik yapılandırılmış');
  const simdi = bagimlilik.simdi();
  const onbellek = belirtecOnbellek.get(bilgi.anahtar);
  if (onbellek && onbellek.sonKullanma > simdi.getTime() + 60000) return onbellek.deger;
  let jwt;
  try { jwt = githubJwtOlustur(bilgi.appId, bilgi.pem, simdi); } catch { throw kodluHata(500, 'yapilandirma', 'github uygulama anahtarı geçersiz'); }
  const yanit = await bagimlilik.fetch('https://api.github.com/app/installations/' + encodeURIComponent(bilgi.kurulumId) + '/access_tokens', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + jwt, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'agents-tr-geri-bildir' }
  });
  const metin = await yanit.text();
  if (!yanit.ok) throw kodluHata(502, 'github', 'github kimlik isteği başarısız: ' + yanit.status);
  let veri;
  try { veri = JSON.parse(metin); } catch { throw kodluHata(502, 'github', 'github yanıtı çözülemedi'); }
  if (!veri || typeof veri.token !== 'string') throw kodluHata(502, 'github', 'github belirteci yok');
  const sonKullanma = Date.parse(veri.expires_at) || simdi.getTime() + 3000000;
  belirtecOnbellek.set(bilgi.anahtar, { deger: veri.token, sonKullanma });
  return veri.token;
}

async function githubIstek(ortam, bagimlilik, yontem, yol, govde, { yenidenDene = true } = {}) {
  const belirtec = await kurulumBelirteciAl(ortam, bagimlilik);
  const yanit = await bagimlilik.fetch('https://api.github.com' + yol, {
    method: yontem,
    headers: {
      Authorization: 'Bearer ' + belirtec, Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'agents-tr-geri-bildir',
      ...(govde ? { 'Content-Type': 'application/json' } : {})
    },
    body: govde ? JSON.stringify(govde) : undefined
  });
  const metin = await yanit.text();
  if (!yanit.ok) {
    if (yanit.status === 401 && yenidenDene) {
      belirtecOnbelleginiTemizle(ortam);
      return githubIstek(ortam, bagimlilik, yontem, yol, govde, { yenidenDene: false });
    }
    const e = kodluHata(502, 'github', 'github isteği başarısız: ' + yanit.status);
    e.githubDurum = yanit.status;
    throw e;
  }
  try { return metin ? JSON.parse(metin) : null; } catch { throw kodluHata(502, 'github', 'github yanıtı çözülemedi'); }
}
