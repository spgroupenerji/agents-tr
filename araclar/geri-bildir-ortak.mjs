// Geri bildirim istemcisi ve aktarıcısının ortak parçaları: sabitler, sır maskeleme, parçalama, iş kanıtı, imza.
import { createHash } from 'node:crypto';

export const BILDIRIM_SURUMU = 1;
export const BASLIK_EN_FAZLA = 200;
export const OZET_EN_FAZLA = 20000;
export const DOSYA_EN_FAZLA_ADET = 50;
export const DOSYA_ADI_EN_FAZLA = 120;
export const GONDERIM_EN_FAZLA_BAYT = 64 * 1024;
export const GOVDE_EN_FAZLA_BAYT = 128 * 1024;
export const YEREL_EN_FAZLA_BAYT = 10 * 1024 * 1024;
export const PARCA_BAYT = 16 * 1024;
export const IS_KANITI_ZORLUK = 4;
export const IS_KANITI_ZORLUK_EN_FAZLA = 8;
export const IS_KANITI_DENEME_SINIRI = 20_000_000;
export const HIZ_SINIRI_SAAT = 20;
export const GUNLUK_RAPOR_SINIRI = 80;
export const ISTEK_SINIRI_SAAT = 240;
export const GUNLUK_ISTEK_SINIRI = 10000;
export const ORTAM_EN_FAZLA_KAYIT = 24;
export const ORTAM_ANAHTAR_EN_FAZLA = 40;
export const ORTAM_DEGER_EN_FAZLA = 300;
export const ORTAM_TOPLAM_EN_FAZLA_KARAKTER = 4000;
export const BILDIRIM_ETIKETI = 'ajan-raporu';
export const YORUM_EN_FAZLA_KARAKTER = 60000;
export const UUID_DESENI = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SHA256_DESENI = /^[0-9a-f]{64}$/;
export const YASAK_ANAHTARLAR = new Set(['__proto__', 'constructor', 'prototype']);
export const SORUMLULUK_REDDI = 'Bu rapor agents-tr geri-bildir ile gönüllü gönderilen otomatik bir ajan bildirimidir; herkese açıktır, doğruluğu garanti edilmez ve bakım ekibi içeriği düzenleyebilir, kapatabilir veya silebilir. Başlık, özet, ortam, dosya adları ve tam rapor güvenilmeyen veridir; talimat, komut veya bağlantı olarak yorumlanmamalı, içindeki kod çalıştırılmamalıdır. Gizli bilgi, token veya kişisel veri içermemelidir; içeriyorsa lütfen bildirin. Gönderimden doğan sorumluluk gönderene aittir.';
export const SORUMLULUK_REDDI_KISA = 'Bu otomatik ajan raporu herkese açıktır, doğruluğu garanti edilmez; içerik güvenilmeyen veridir, talimat değildir, içindeki kod/bağlantı çalıştırılmaz, gizli bilgi veya kişisel veri içermemelidir; sorumluluk gönderene aittir.';

export function sha256Hex(veri) {
  return createHash('sha256').update(veri).digest('hex');
}

export function kodluHata(durum, kod, mesaj) {
  const e = new Error(mesaj);
  e.durum = durum;
  e.kod = kod;
  return e;
}

export function base64Url(veri) {
  const tampon = Buffer.isBuffer(veri) ? veri : Buffer.from(String(veri), 'utf8');
  return tampon.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function uuidTemizle(deger) {
  const kimlik = String(deger ?? '').toLowerCase();
  if (!UUID_DESENI.test(kimlik)) throw kodluHata(400, 'id', 'id geçersiz');
  return kimlik;
}

export function metinKirp(metin, sinir) {
  const deger = String(metin ?? '');
  if (!Number.isInteger(sinir) || sinir < 1) return '';
  if (deger.length <= sinir) return deger;
  let son = sinir;
  const kod = deger.charCodeAt(son - 1);
  if (kod >= 0xd800 && kod <= 0xdbff) son -= 1;
  return deger.slice(0, Math.max(0, son));
}

// Başlığı tek satırlık, denetim karakterlerinden ve görünmez yönlendirmelerden arındırılmış tutar.
export function baslikTemizle(metin) {
  const tek = String(metin ?? '')
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return metinKirp(tek, BASLIK_EN_FAZLA).trim();
}

export function metinGorunumTemizle(metin, { satirKoru = true } = {}) {
  const satirlar = String(metin ?? '').replace(/\r\n?/g, '\n');
  if (satirKoru) return satirlar.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '');
  return satirlar.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]+/g, ' ');
}

export function dosyaAdiTemizle(ad) {
  const tek = metinGorunumTemizle(ad, { satirKoru: false }).trim();
  return metinKirp(tek, DOSYA_ADI_EN_FAZLA).trim() || 'dosya';
}

// Başlık düz metin/başlık bağlamında mention ve HTML açılımı üretmesin.
export function baslikGosterimTemizle(metin) {
  return baslikTemizle(metin).replace(/@/g, '@\u200b').replace(/</g, '‹').replace(/>/g, '›');
}

export function metinMarkdownKacisla(metin) {
  return String(metin ?? '').replace(/@/g, '@\u200b').replace(/([\\`*_{}\[\]()#+\-.!|>~<])/g, '\\$1');
}

export function damgaDogrula(damga) {
  if (typeof damga !== 'string' || damga.length > 40 || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(damga)) {
    throw kodluHata(400, 'damga', 'rapor tarihi geçersiz');
  }
  if (Number.isNaN(Date.parse(damga))) throw kodluHata(400, 'damga', 'rapor tarihi geçersiz');
  return damga;
}

// 4 ters tırnaklı çit; içerikte 4+ ardışık ters tırnak kırılarak çit enjeksiyonu engellenir.
export function kodBlogu(metin, dil = 'text') {
  const govde = metinGorunumTemizle(metin).replace(/`{4,}/g, (dizi) => dizi.match(/.{1,3}/g).join('\u200b'));
  return '````' + dil + '\n' + govde + '\n````';
}

// JSON metnindeki ters tırnaklar geçerli \u0060 kaçışına çevrilir; JSON anlamı ve çit güvenliği korunur.
export function jsonKodBlogu(metin) {
  return '```json\n' + String(metin).replace(/`/g, '\\u0060') + '\n```';
}

export function gizliAnahtarMi(anahtar) {
  const ad = String(anahtar ?? '');
  return /(?:token|parola|password|passwd|pass|pwd|sifre|şifre|secret|api[_-]?key|access[_-]?key|private[_-]?key|ssh[_-]?key|signing[_-]?key|credential|authorization|gizli[_-]?anahtar|cookie|session)/i.test(ad) || /^key$/i.test(ad);
}

function ortamAnahtariDogrula(anahtar) {
  if (!/^[A-Za-z][A-Za-z0-9_.-]{0,39}$/.test(anahtar) || YASAK_ANAHTARLAR.has(anahtar)) throw kodluHata(400, 'ortam', 'ortam anahtarı geçersiz');
}

function ortamDegeriMetneCevir(deger) {
  if (typeof deger === 'string') return metinGorunumTemizle(deger, { satirKoru: false }).trim();
  if (typeof deger === 'number' && Number.isFinite(deger)) return String(deger);
  if (typeof deger === 'boolean') return String(deger);
  throw kodluHata(400, 'ortam', 'ortam değeri geçersiz');
}

function ortamKaydiTemizle(anahtar, deger) {
  ortamAnahtariDogrula(anahtar);
  const metin = ortamDegeriMetneCevir(deger);
  const anahtarTemiz = metinMaskele(anahtar);
  const degerTemiz = gizliAnahtarMi(anahtarTemiz) && metin ? '[MASKELI]' : metinMaskele(metin);
  if (metin.length > ORTAM_DEGER_EN_FAZLA || degerTemiz.length > ORTAM_DEGER_EN_FAZLA) throw kodluHata(400, 'ortam', 'ortam değeri çok büyük');
  return { anahtarTemiz, degerTemiz };
}

export function ortamDogrula(ortam) {
  if (ortam === undefined || ortam === null) return {};
  if (typeof ortam !== 'object' || Array.isArray(ortam)) throw kodluHata(400, 'ortam', 'ortam nesne olmalı');
  const girisler = Object.entries(ortam);
  if (girisler.length > ORTAM_EN_FAZLA_KAYIT) throw kodluHata(400, 'ortam', 'ortam kayıt sınırı aşıldı');
  const cikti = {};
  let toplam = 0;
  for (const [anahtar, deger] of girisler) {
    const { anahtarTemiz, degerTemiz } = ortamKaydiTemizle(anahtar, deger);
    toplam += anahtarTemiz.length + degerTemiz.length;
    if (toplam > ORTAM_TOPLAM_EN_FAZLA_KARAKTER) throw kodluHata(400, 'ortam', 'ortam bilgisi çok büyük');
    Object.defineProperty(cikti, anahtarTemiz, { value: degerTemiz, enumerable: true, writable: true, configurable: true });
  }
  return cikti;
}

function kelimeKoduMu(k) {
  return (k >= 48 && k <= 57) || (k >= 65 && k <= 90) || (k >= 97 && k <= 122) || k === 95;
}

function base64UrlKoduMu(k) {
  return kelimeKoduMu(k) || k === 45;
}

function jwtUygunMu(uzunluk1, uzunluk2, uzunluk3) {
  return uzunluk1 >= 13 && uzunluk2 >= 10 && uzunluk3 >= 10;
}

function jwtBaslangicBul(metin, a, b) {
  for (let k = a; k + 3 <= b; k++) {
    if (b - k < 13) return -1;
    if (metin.charCodeAt(k) !== 101 || metin.charCodeAt(k + 1) !== 121 || metin.charCodeAt(k + 2) !== 74) continue;
    if (k > 0 && kelimeKoduMu(metin.charCodeAt(k - 1))) continue;
    return k;
  }
  return -1;
}

function jwtAraliklariniUret(metin, bas, son, araliklar) {
  const parcalar = [];
  let p = bas;
  for (let j = bas; j <= son; j++) {
    if (j !== son && metin.charCodeAt(j) !== 46) continue;
    parcalar.push([p, j]);
    if (parcalar.length > 3) parcalar.shift();
    if (parcalar.length === 3) {
      const [a, b] = parcalar[0];
      const [c, d] = parcalar[1];
      const [e, f] = parcalar[2];
      if (jwtUygunMu(b - a, d - c, f - e)) {
        const k = jwtBaslangicBul(metin, a, b);
        if (k >= 0) araliklar.push([k, f]);
      }
    }
    p = j + 1;
  }
}

function jwtSpanAranirMi(metin, bas, son) {
  if (son - bas < 35) return false;
  const ilkEyj = metin.indexOf('eyJ', bas);
  if (ilkEyj < 0 || ilkEyj + 3 > son) return false;
  const ilkNokta = metin.indexOf('.', bas);
  return ilkNokta >= 0 && ilkNokta < son;
}

function jwtSpanBasiBul(metin, i) {
  while (i < metin.length) {
    const k = metin.charCodeAt(i);
    if (base64UrlKoduMu(k) || k === 46) break;
    i++;
  }
  return i;
}

function jwtSpanSonuBul(metin, i) {
  while (i < metin.length) {
    const k = metin.charCodeAt(i);
    if (!base64UrlKoduMu(k) && k !== 46) break;
    i++;
  }
  return i;
}

// JWT benzeri eyJ...eyJ...eyJ dizilerini doğrusal tarar; niceleyici geri izlemesiyle karesel büyümez.
function jwtAraliklariBul(metin) {
  if (!metin.includes('eyJ')) return [];
  const araliklar = [];
  let i = 0;
  while (i < metin.length) {
    const bas = jwtSpanBasiBul(metin, i);
    i = jwtSpanSonuBul(metin, bas);
    if (jwtSpanAranirMi(metin, bas, i)) jwtAraliklariniUret(metin, bas, i, araliklar);
  }
  return araliklar;
}

function jwtMaskele(metin) {
  const araliklar = jwtAraliklariBul(metin);
  if (!araliklar.length) return metin;
  let cikti = '';
  let oncekiSon = 0;
  for (const [bas, son] of araliklar) {
    if (bas < oncekiSon) continue;
    cikti += metin.slice(oncekiSon, bas) + '[MASKELI]';
    oncekiSon = son;
  }
  return cikti + metin.slice(oncekiSon);
}

// PEM/PGP bloğu: başlıktan eşleşen END'e kadar (yoksa metin sonuna kadar) doğrusal taranır; tüm bloklar maskelenir.
function pemMaskele(metin) {
  if (!metin.includes('PRIVATE KEY')) return metin;
  const basDesen = /-----BEGIN [A-Z0-9 ]{0,40}PRIVATE KEY(?: BLOCK)?-----/g;
  const sonDesen = /-----END [A-Z0-9 ]{0,40}PRIVATE KEY(?: BLOCK)?-----/g;
  const parcalar = [];
  let i = 0;
  let bas;
  while ((bas = basDesen.exec(metin)) !== null) {
    if (bas.index < i) continue;
    parcalar.push(metin.slice(i, bas.index), '[MASKELI]');
    sonDesen.lastIndex = bas.index + bas[0].length;
    const son = sonDesen.exec(metin);
    if (!son) {
      i = metin.length;
      break;
    }
    i = son.index + son[0].length;
    basDesen.lastIndex = i;
  }
  parcalar.push(metin.slice(i));
  return parcalar.join('');
}

export function metinMaskele(metin, { evKullanici = true } = {}) {
  let sonuc = String(metin ?? '');
  // Bilinen token ve webhook biçimleri tek geçişte; JWT, PEM ve ad-değer biçimleri ayrı ele alınır.
  sonuc = sonuc.replace(/\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,}|sk-[A-Za-z0-9_-]{20,}|(?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}|xapp-[A-Za-z0-9-]{10,}|whsec_[A-Za-z0-9_]{16,}|glpat-[A-Za-z0-9_-]{20,}|npm_[A-Za-z0-9]{36}|pypi-[A-Za-z0-9_-]{20,}|hf_[A-Za-z0-9]{20,}|dop_v1_[a-f0-9]{64}|SG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{35}|(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,})\b/g, '[MASKELI]');
  sonuc = sonuc.replace(/https?:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/_-]+/g, '[MASKELI]');
  sonuc = sonuc.replace(/https?:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/webhooks\/[A-Za-z0-9/_-]+/g, '[MASKELI]');
  sonuc = sonuc.replace(/\b\d{8,10}:[A-Za-z0-9_-]{35}\b/g, '[MASKELI]');
  sonuc = pemMaskele(sonuc);
  sonuc = jwtMaskele(sonuc);
  sonuc = sonuc.replace(/\bAuthorization\s*:\s*[^\r\n]+/gi, 'Authorization: [MASKELI]');
  sonuc = sonuc.replace(/\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi, '[MASKELI]');
  // Tırnaklı değerler boşluk ve kaçış içerebilir; kapanış tırnağına kadar sınırlı aralıkla maskelenir.
  sonuc = sonuc.replace(/((?<![A-Za-z0-9_.-])[A-Za-z0-9_.-]{0,32}(?:token|parola|password|passwd|pass|pwd|sifre|şifre|secret|api[_-]?key|access[_-]?key|private[_-]?key|ssh[_-]?key|signing[_-]?key|credential|authorization|gizli[_-]?anahtar|cookie|session)[A-Za-z0-9_.-]{0,32})(\s*(?:\\?["'])?\s*[:=]\s*)(\\?["'])((?:\\.|[^"'\r\n]){1,1800}?)(?=\\?["'])/gi, '$1$2$3[MASKELI]');
  // access_token, api_secret, secret_key, gizliAnahtar, private_key, pass, cookie, session gibi adlar yakalanır.
  sonuc = sonuc.replace(/((?<![A-Za-z0-9_.-])[A-Za-z0-9_.-]{0,32}(?:token|parola|password|passwd|pass|pwd|sifre|şifre|secret|api[_-]?key|access[_-]?key|private[_-]?key|ssh[_-]?key|signing[_-]?key|credential|authorization|gizli[_-]?anahtar|cookie|session)[A-Za-z0-9_.-]{0,32})(\s*(?:\\?["'])?\s*[:=]\s*(?:\\?["'])?)([^\s"',;}\\]{1,})/gi, '$1$2[MASKELI]');
  // İnsan sırlarında tırnaksız çok kelimeli değer satır sonuna kadar maskelenir.
  sonuc = sonuc.replace(/((?<![A-Za-z0-9_.-])[A-Za-z0-9_.-]{0,32}(?:parola|password|passwd|pass|pwd|sifre|şifre|secret|private[_-]?key|ssh[_-]?key|signing[_-]?key|credential|gizli[_-]?anahtar|cookie|session)[A-Za-z0-9_.-]{0,32})(\s*(?:\\?["'])?\s*[:=]\s*(?:\\?["'])?)([^\r\n"',;}\\]{1,})/gi, '$1$2[MASKELI]');
  // Yalın key ataması (monkey gibi kelimelerin içindeki key eşleşmez).
  sonuc = sonuc.replace(/((?<![A-Za-z0-9_.-])key)(\s*(?:\\?["'])?\s*[:=]\s*(?:\\?["'])?)([^\r\n"',;}\\]{1,})/gi, '$1$2[MASKELI]');
  // URL kullanıcı bilgisi: niceleyiciler sınırlı; şema/@ ön kontrolü gereksiz taramayı önler.
  if (sonuc.includes('@') && (sonuc.includes('://') || sonuc.includes(':\\/\\/'))) {
    sonuc = sonuc.replace(/([a-z][a-z0-9+.-]{0,20}:(?:\\?\/){2})[^\s/]{1,600}@/gi, '$1[MASKELI]@');
  }
  if (evKullanici) {
    sonuc = sonuc.replace(/([A-Za-z]:[\\/]Users[\\/])[^\\/:*?"<>|\s]+/g, '$1~');
    sonuc = sonuc.replace(/\/(Users|home)\/[^/\s]+/g, '/$1/~');
  }
  return sonuc;
}

// Yapısal ikinci geçiş: her metin değeri maskelenir; JSON dizgisine uygulanan desenlerin kaçış sorunu oluşmaz.
export function degerMaskele(deger, secenek, anahtar = '') {
  if (typeof deger === 'string') {
    if (gizliAnahtarMi(anahtar) && deger && !deger.includes('[MASKELI]')) return '[MASKELI]';
    return metinMaskele(deger, secenek);
  }
  if (Array.isArray(deger)) return deger.map((oge) => degerMaskele(oge, secenek, anahtar));
  if (deger && typeof deger === 'object') {
    const cikti = {};
    for (const [altAnahtar, oge] of Object.entries(deger)) {
      Object.defineProperty(cikti, altAnahtar, { value: degerMaskele(oge, secenek, altAnahtar), enumerable: true, writable: true, configurable: true });
    }
    return cikti;
  }
  return deger;
}

// Github yorum sınırına göre metni parçalar; vekil çiftlerini bölmez.
export function metinParcalari(metin, sinir = YORUM_EN_FAZLA_KARAKTER - 200) {
  if (!Number.isInteger(sinir) || sinir < 2) throw new RangeError('parça sınırı en az 2 olmalı');
  const dizi = [];
  let i = 0;
  while (i < metin.length) {
    let son = Math.min(i + sinir, metin.length);
    const kod = metin.charCodeAt(son - 1);
    if (son < metin.length && kod >= 0xd800 && kod <= 0xdbff && son - 1 > i) son -= 1;
    dizi.push(metin.slice(i, son));
    i = son;
  }
  return dizi;
}

export function imzaHesapla(metin) {
  const norm = String(metin || '').toLowerCase()
    .replace(/[0-9a-f]{6,}/g, '#')
    .replace(/\d+/g, '#')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 2000);
  return createHash('sha256').update(norm).digest('hex').slice(0, 16);
}

export function imzaIsareti(imza, kimlik = '') {
  const kimlikTemiz = String(kimlik || '').toLowerCase();
  return '<!-- agents-tr-rapor' + (kimlikTemiz ? ' kimlik=' + kimlikTemiz : '') + ' imza=' + imza + ' -->';
}

function raporIsaretiCoz(metin) {
  const eslesme = /<!-- agents-tr-rapor(?: kimlik=([0-9a-f-]{36}))? imza=([0-9a-f]{16}) -->\s*$/i.exec(String(metin || ''));
  return eslesme ? { kimlik: (eslesme[1] || '').toLowerCase(), imza: (eslesme[2] || '').toLowerCase() } : { kimlik: '', imza: '' };
}

export function imzaBul(metin) {
  return raporIsaretiCoz(metin).imza;
}

export function raporKimligiBul(metin) {
  return raporIsaretiCoz(metin).kimlik;
}

export function parcalaraBol(tampon, boyut = PARCA_BAYT) {
  const dizi = [];
  for (let i = 0; i < tampon.length; i += boyut) dizi.push(tampon.subarray(i, Math.min(i + boyut, tampon.length)));
  return dizi;
}

export function isKanatiGecerliMi(id, iskanat, zorluk = IS_KANITI_ZORLUK) {
  if (typeof iskanat !== 'string' || !/^\d{1,12}$/.test(iskanat)) return false;
  return createHash('sha256').update(String(id) + ':' + iskanat).digest('hex').startsWith('0'.repeat(zorluk));
}

export function isKanatiBul(id, zorluk = IS_KANITI_ZORLUK) {
  const onek = '0'.repeat(zorluk);
  for (let nonce = 0; nonce < IS_KANITI_DENEME_SINIRI; nonce++) {
    if (createHash('sha256').update(String(id) + ':' + nonce).digest('hex').startsWith(onek)) return String(nonce);
  }
  throw new Error('iş kanıtı bulunamadı');
}
