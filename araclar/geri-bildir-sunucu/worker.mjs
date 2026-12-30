// Ajan geri bildirim aktarıcısı: token'sız POST'ları GitHub sorununa ve (varsa) özel rapora çevirir.
// Cloudflare Worker girişi export default { fetch }; iş mantığı istekIsle() içindedir, testler Node'da koşar.
import { createSign } from 'node:crypto';
import {
  BASLIK_EN_FAZLA, BILDIRIM_ETIKETI, BILDIRIM_SURUMU, DOSYA_ADI_EN_FAZLA, DOSYA_EN_FAZLA_ADET, IS_KANITI_ZORLUK,
  OZET_EN_FAZLA, PARCA_BAYT, SHA256_DESENI, TOPLAM_EN_FAZLA_BAYT, UUID_DESENI, YORUM_EN_FAZLA_KARAKTER,
  base64Url, degerMaskele, imzaBul, imzaHesapla, imzaIsareti, isKanatiGecerliMi, kodluHata, metinMaskele, sha256Hex
} from '../geri-bildir-ortak.mjs';

export const RAPOR_TTL_SN = 86400;
export const HIZ_SINIRI_SAAT = 20;
const GOVDE_EN_FAZLA_KARAKTER = 2 * 1024 * 1024;

export default {
  async fetch(istek, ortam) {
    return istekIsle(istek, ortam, { fetch: globalThis.fetch.bind(globalThis), simdi: () => new Date() });
  }
};

export async function istekIsle(istek, ortam, bagimlilik = {}) {
  const yontem = istek.method.toUpperCase();
  const yol = new URL(istek.url).pathname;
  try {
    if (yontem === 'GET' && yol === '/bilgi') return json(200, bilgi(ortam));
    if (yontem === 'POST' && (yol === '/rapor/baslat' || yol === '/rapor/parca' || yol === '/rapor/tamamla')) {
      const govde = await govdeOku(istek);
      if (yol === '/rapor/baslat') return json(200, await raporBaslat(govde, istek, ortam, bagimlilik));
      if (yol === '/rapor/parca') return json(200, await raporParca(govde, ortam));
      return json(200, await raporTamamla(govde, ortam, bagimlilik));
    }
    return json(404, hata('yol-yok', 'bilinmeyen yol'));
  } catch (e) {
    if (e && e.kod) return json(e.durum || 400, hata(e.kod, e.message));
    return json(500, hata('sunucu', 'beklenmeyen hata'));
  }
}

function hata(kod, mesaj) { return { hata: { kod, mesaj } }; }

function json(durum, govde) {
  return new Response(JSON.stringify(govde), { status: durum, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

function bilgi(ortam) {
  return {
    surum: BILDIRIM_SURUMU, parcaBayt: PARCA_BAYT, enFazlaBayt: TOPLAM_EN_FAZLA_BAYT,
    isKanitiZorluk: IS_KANITI_ZORLUK, etiket: BILDIRIM_ETIKETI, gizliDepo: Boolean(ortam.RAPOR_REPO)
  };
}

async function govdeOku(istek) {
  const metin = await istek.text();
  if (metin.length > GOVDE_EN_FAZLA_KARAKTER) throw kodluHata(413, 'boyut', 'gövde çok büyük');
  try { return JSON.parse(metin); } catch { throw kodluHata(400, 'govde', 'gövde JSON değil'); }
}

function baslatGovdesiCoz(govde) {
  if (!govde || typeof govde !== 'object') throw kodluHata(400, 'govde', 'gövde nesne olmalı');
  if (govde.surum !== BILDIRIM_SURUMU) throw kodluHata(400, 'surum', 'protokol sürümü desteklenmiyor');
  if (typeof govde.web === 'string' && govde.web.trim()) throw kodluHata(400, 'govde', 'gövde geçersiz');
  if (typeof govde.id !== 'string' || !UUID_DESENI.test(govde.id)) throw kodluHata(400, 'id', 'id geçersiz');
  return govde;
}

function dosyaDogrula(d) {
  if (!d || typeof d.ad !== 'string' || !d.ad || d.ad.length > DOSYA_ADI_EN_FAZLA) throw kodluHata(400, 'dosyalar', 'dosya adı geçersiz');
  if (!Number.isInteger(d.boyut) || d.boyut < 0 || typeof d.sha256 !== 'string' || !SHA256_DESENI.test(d.sha256)) throw kodluHata(400, 'dosyalar', 'dosya özeti geçersiz');
}

function baslatIcerigiDogrula(govde) {
  const baslik = typeof govde.baslik === 'string' ? govde.baslik.trim() : '';
  if (!baslik || baslik.length > BASLIK_EN_FAZLA) throw kodluHata(400, 'baslik', 'başlık 1-' + BASLIK_EN_FAZLA + ' karakter olmalı');
  if (typeof govde.ozet !== 'string' || govde.ozet.length > OZET_EN_FAZLA) throw kodluHata(400, 'ozet', 'özet sınırı aşıldı');
  const ortam = govde.ortam && typeof govde.ortam === 'object' && !Array.isArray(govde.ortam) ? govde.ortam : {};
  if (JSON.stringify(ortam).length > 4000) throw kodluHata(400, 'ortam', 'ortam bilgisi çok büyük');
  const dosyalar = Array.isArray(govde.dosyalar) ? govde.dosyalar : [];
  if (dosyalar.length > DOSYA_EN_FAZLA_ADET) throw kodluHata(400, 'dosyalar', 'dosya sayısı sınırı aşıldı');
  for (const d of dosyalar) dosyaDogrula(d);
  return { baslik, ozet: govde.ozet, ortam, dosyalar };
}

function baslatBoyutDogrula(govde) {
  if (!Number.isInteger(govde.toplamBayt) || govde.toplamBayt <= 0 || govde.toplamBayt > TOPLAM_EN_FAZLA_BAYT) throw kodluHata(413, 'boyut', 'rapor boyutu sınırın dışında');
  if (typeof govde.toplamSha256 !== 'string' || !SHA256_DESENI.test(govde.toplamSha256)) throw kodluHata(400, 'ozet', 'toplam özet geçersiz');
  const parcaSayisi = Math.ceil(govde.toplamBayt / PARCA_BAYT);
  if (govde.parcaSayisi !== parcaSayisi) throw kodluHata(400, 'parca', 'parça sayısı tutmuyor');
  if (!isKanatiGecerliMi(govde.id, govde.iskanat, IS_KANITI_ZORLUK)) throw kodluHata(400, 'is-kaniti', 'iş kanıtı geçersiz');
  return { toplamBayt: govde.toplamBayt, toplamSha256: govde.toplamSha256, parcaSayisi };
}

async function hizDenetle(kv, istek, simdi) {
  const ip = istek.headers.get('CF-Connecting-IP') || 'bilinmiyor';
  const anahtar = 'hiz:' + ip + ':' + simdi.toISOString().slice(0, 13);
  const sayi = Number(await kv.get(anahtar)) || 0;
  if (sayi >= HIZ_SINIRI_SAAT) throw kodluHata(429, 'hiz', 'çok sık istek; sonra deneyin');
  await kv.put(anahtar, String(sayi + 1), { expirationTtl: 7200 });
}

async function raporBaslat(govdeHam, istek, ortam, bagimlilik) {
  const govde = baslatGovdesiCoz(govdeHam);
  const icerik = baslatIcerigiDogrula(govde);
  const boyut = baslatBoyutDogrula(govde);
  const kv = ortam.RAPORLAR;
  if (!kv) throw kodluHata(500, 'yapilandirma', 'aktarıcı eksik yapılandırılmış');
  const anahtar = 'rapor:' + govde.id + ':meta';
  const mevcutHam = await kv.get(anahtar);
  if (mevcutHam) {
    const mevcut = JSON.parse(mevcutHam);
    if (mevcut.toplamSha256 !== govde.toplamSha256) throw kodluHata(409, 'cakisma', 'aynı kimlikle farklı rapor');
    return { id: govde.id, gizliDepo: Boolean(ortam.RAPOR_REPO) };
  }
  await hizDenetle(kv, istek, bagimlilik.simdi());
  const meta = { id: govde.id, ...icerik, ...boyut, imza: imzaHesapla(icerik.baslik + '\n' + icerik.ozet) };
  await kv.put(anahtar, JSON.stringify(meta), { expirationTtl: RAPOR_TTL_SN });
  return { id: govde.id, gizliDepo: Boolean(ortam.RAPOR_REPO) };
}

async function raporParca(govde, ortam) {
  const kv = ortam.RAPORLAR;
  if (!kv) throw kodluHata(500, 'yapilandirma', 'aktarıcı eksik yapılandırılmış');
  if (!govde || typeof govde.id !== 'string' || !UUID_DESENI.test(govde.id)) throw kodluHata(400, 'id', 'id geçersiz');
  const metaHam = await kv.get('rapor:' + govde.id + ':meta');
  if (!metaHam) throw kodluHata(404, 'rapor-yok', 'rapor başlatılmamış');
  const meta = JSON.parse(metaHam);
  if (!Number.isInteger(govde.sira) || govde.sira < 0 || govde.sira >= meta.parcaSayisi) throw kodluHata(400, 'sira', 'parça sırası geçersiz');
  if (typeof govde.sha256 !== 'string' || !SHA256_DESENI.test(govde.sha256)) throw kodluHata(400, 'ozet', 'parça özeti geçersiz');
  if (typeof govde.veri !== 'string' || govde.veri.length > Math.ceil(PARCA_BAYT / 3) * 4 + 4) throw kodluHata(413, 'boyut', 'parça çok büyük');
  const ham = Buffer.from(govde.veri, 'base64');
  if (ham.length < 1 || ham.length > PARCA_BAYT) throw kodluHata(413, 'boyut', 'parça boyutu geçersiz');
  if (sha256Hex(ham) !== govde.sha256) throw kodluHata(400, 'ozet', 'parça özeti tutmuyor');
  const anahtar = 'rapor:' + govde.id + ':parca:' + govde.sira;
  if (!(await kv.get(anahtar))) await kv.put(anahtar, govde.veri, { expirationTtl: RAPOR_TTL_SN });
  return { sira: govde.sira, alindi: true };
}

async function raporTamamla(govde, ortam, bagimlilik) {
  const kv = ortam.RAPORLAR;
  if (!kv) throw kodluHata(500, 'yapilandirma', 'aktarıcı eksik yapılandırılmış');
  if (!govde || typeof govde.id !== 'string' || !UUID_DESENI.test(govde.id)) throw kodluHata(400, 'id', 'id geçersiz');
  const metaHam = await kv.get('rapor:' + govde.id + ':meta');
  if (!metaHam) throw kodluHata(404, 'rapor-yok', 'rapor başlatılmamış');
  const sonucHam = await kv.get('rapor:' + govde.id + ':sonuc');
  if (sonucHam) return JSON.parse(sonucHam);
  const meta = JSON.parse(metaHam);
  const parcalar = [];
  for (let i = 0; i < meta.parcaSayisi; i++) {
    const parca = await kv.get('rapor:' + govde.id + ':parca:' + i);
    if (!parca) throw kodluHata(400, 'eksik-parca', 'parça eksik: ' + i);
    parcalar.push(Buffer.from(parca, 'base64'));
  }
  const ham = Buffer.concat(parcalar);
  if (sha256Hex(ham) !== meta.toplamSha256) throw kodluHata(400, 'bozuk', 'rapor özeti tutmuyor');
  let rapor;
  try { rapor = JSON.parse(ham.toString('utf8')); } catch { throw kodluHata(400, 'bozuk', 'rapor JSON değil'); }
  if (!rapor || typeof rapor !== 'object' || !Array.isArray(rapor.dosyalar)) throw kodluHata(400, 'bozuk', 'rapor biçimi geçersiz');
  if (ham.length !== meta.toplamBayt) throw kodluHata(400, 'bozuk', 'rapor boyu tutmuyor');
  dosyaMetaDogrula(meta, rapor);
  // Sunucu tarafı ikinci maskeleme yapısaldır: her metin değeri yeniden maskelenir, JSON dizgisi bozulmaz.
  const temiz = degerMaskele(rapor);
  const sonuc = await githubRaporAc(meta, temiz, ortam, bagimlilik);
  await kv.put('rapor:' + govde.id + ':sonuc', JSON.stringify(sonuc), { expirationTtl: RAPOR_TTL_SN * 30 });
  return sonuc;
}

function dosyaMetaDogrula(meta, rapor) {
  const beklenen = Array.isArray(meta.dosyalar) ? meta.dosyalar : [];
  if (beklenen.length !== rapor.dosyalar.length) throw kodluHata(400, 'bozuk', 'dosya listesi tutmuyor');
  for (let i = 0; i < beklenen.length; i++) {
    const d = rapor.dosyalar[i];
    if (!d || typeof d.ad !== 'string' || typeof d.icerik !== 'string') throw kodluHata(400, 'bozuk', 'dosya biçimi geçersiz');
    const bayt = Buffer.from(d.icerik, 'utf8');
    if (beklenen[i].ad !== d.ad || beklenen[i].boyut !== bayt.length || beklenen[i].sha256 !== sha256Hex(bayt)) {
      throw kodluHata(400, 'bozuk', 'dosya özeti tutmuyor: ' + d.ad);
    }
  }
}

function metinParcalari(metin, sinir) {
  const dizi = [];
  let parca = '';
  for (const karakter of metin) {
    if (parca.length + karakter.length > sinir) { dizi.push(parca); parca = ''; }
    parca += karakter;
  }
  if (parca) dizi.push(parca);
  return dizi;
}

function sorunGovdesi(meta, tamBolum) {
  const ortamSatirlari = Object.entries(meta.ortam || {}).map(([k, v]) => '- ' + metinMaskele(k) + ': ' + metinMaskele(String(v))).join('\n') || '- yok';
  const dosyaSatirlari = (meta.dosyalar || []).map((d) => '- ' + metinMaskele(String(d.ad)) + ' (' + d.boyut + ' bayt, sha256 ' + String(d.sha256).slice(0, 12) + '…)').join('\n') || '- yok';
  const ozet = metinMaskele(meta.ozet || '(özet yok)').slice(0, OZET_EN_FAZLA).replace(/<!--/g, '&lt;!--');
  return [
    '## Ajan raporu', '',
    ozet, '',
    '### Ortam', ortamSatirlari, '',
    '### Dosyalar', dosyaSatirlari, '',
    tamBolum, '',
    imzaIsareti(meta.imza)
  ].join('\n');
}

async function ozelRaporYaz(ortam, bagimlilik, id, tamRapor) {
  const [sahip, depo] = String(ortam.RAPOR_REPO).split('/');
  const dizin = String(ortam.RAPOR_DIZIN || 'raporlar').replace(/^\/+|\/+$/g, '');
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
  for (const yorum of yorumlar) {
    await githubIstek(ortam, bagimlilik, 'POST', '/repos/' + hedef.sahip + '/' + hedef.depo + '/issues/' + hedef.no + '/comments', { body: yorum });
  }
}

// Aynı imza araması sayfalıdır: 100'den çok açık sorunda da tekrar bulunur.
async function acikSorunlariBul(ortam, bagimlilik, hedef) {
  const bulunan = [];
  for (let sayfa = 1; sayfa <= 10; sayfa++) {
    const grup = await githubIstek(ortam, bagimlilik, 'GET', '/repos/' + hedef.sahip + '/' + hedef.depo + '/issues?state=open&labels=' + encodeURIComponent(BILDIRIM_ETIKETI) + '&per_page=100&page=' + sayfa);
    if (!Array.isArray(grup)) break;
    bulunan.push(...grup);
    if (grup.length < 100) break;
  }
  return bulunan;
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

async function githubRaporAc(meta, rapor, ortam, bagimlilik) {
  const [sahip, depo] = String(ortam.ISSUE_REPO || '').split('/');
  if (!sahip || !depo) throw kodluHata(500, 'yapilandirma', 'aktarıcı eksik yapılandırılmış');
  const hedef = { sahip, depo };
  const tamRapor = JSON.stringify(rapor, null, 2);
  const ozelYol = ortam.RAPOR_REPO ? await ozelRaporYaz(ortam, bagimlilik, meta.id, tamRapor) : '';
  const yorumlar = ortam.RAPOR_REPO ? [] : metinParcalari(tamRapor, YORUM_EN_FAZLA_KARAKTER - 200).map((p) => '```json\n' + p + '\n```');
  const tamBolum = ozelYol
    ? '### Tam rapor\nÖzel depoda: https://github.com/' + ortam.RAPOR_REPO + '/blob/HEAD/' + ozelYol
    : '### Tam rapor\nBu sorunun yorumlarında (' + yorumlar.length + ' yorum, herkese açık).';
  const govde = sorunGovdesi(meta, tamBolum);
  await etiketHazirla(ortam, bagimlilik, hedef);
  const mevcutlar = await acikSorunlariBul(ortam, bagimlilik, hedef);
  const ayni = mevcutlar.find((s) => imzaBul(s.body || '') === meta.imza) || null;
  if (ayni) {
    await yorumlariYaz(ortam, bagimlilik, { ...hedef, no: ayni.number }, [...yorumlar, 'Aynı hata tekrar bildirildi (rapor kimliği: ' + meta.id + ').']);
    return { url: ayni.html_url, yorum: true, gizliDepo: Boolean(ortam.RAPOR_REPO) };
  }
  const sorun = await githubIstek(ortam, bagimlilik, 'POST', '/repos/' + sahip + '/' + depo + '/issues', {
    title: '[ajan-raporu] ' + metinMaskele(meta.baslik), body: govde, labels: [BILDIRIM_ETIKETI]
  });
  await yorumlariYaz(ortam, bagimlilik, { ...hedef, no: sorun.number }, yorumlar);
  return { url: sorun.html_url, yorum: false, gizliDepo: Boolean(ortam.RAPOR_REPO) };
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

async function kurulumBelirteciAl(ortam, bagimlilik) {
  const appId = String(ortam.GITHUB_APP_ID || '');
  const kurulumId = String(ortam.GITHUB_APP_INSTALLATION_ID || '');
  const pem = String(ortam.GITHUB_APP_PRIVATE_KEY || '').replace(/\\n/g, '\n');
  if (!/^\d+$/.test(appId) || !/^\d+$/.test(kurulumId) || !pem) throw kodluHata(500, 'yapilandirma', 'aktarıcı eksik yapılandırılmış');
  const anahtar = appId + ':' + kurulumId + ':' + sha256Hex(pem).slice(0, 12);
  const simdi = bagimlilik.simdi();
  const onbellek = belirtecOnbellek.get(anahtar);
  if (onbellek && onbellek.sonKullanma > simdi.getTime() + 60000) return onbellek.deger;
  const jwt = githubJwtOlustur(appId, pem, simdi);
  const yanit = await bagimlilik.fetch('https://api.github.com/app/installations/' + encodeURIComponent(kurulumId) + '/access_tokens', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + jwt, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'agents-tr-geri-bildir' }
  });
  const metin = await yanit.text();
  if (!yanit.ok) throw kodluHata(502, 'github', 'github kimlik isteği başarısız: ' + yanit.status);
  let veri;
  try { veri = JSON.parse(metin); } catch { throw kodluHata(502, 'github', 'github yanıtı çözülemedi'); }
  if (!veri || typeof veri.token !== 'string') throw kodluHata(502, 'github', 'github belirteci yok');
  const sonKullanma = Date.parse(veri.expires_at) || simdi.getTime() + 3000000;
  belirtecOnbellek.set(anahtar, { deger: veri.token, sonKullanma });
  return veri.token;
}

async function githubIstek(ortam, bagimlilik, yontem, yol, govde) {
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
    const e = kodluHata(502, 'github', 'github isteği başarısız: ' + yanit.status);
    e.githubDurum = yanit.status;
    throw e;
  }
  try { return metin ? JSON.parse(metin) : null; } catch { throw kodluHata(502, 'github', 'github yanıtı çözülemedi'); }
}
