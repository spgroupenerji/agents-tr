// Geri bildirim istemcisi ve aktarıcısının ortak parçaları: sabitler, sır maskeleme, parçalama, iş kanıtı, imza.
import { createHash } from 'node:crypto';

export const BILDIRIM_SURUMU = 1;
export const BASLIK_EN_FAZLA = 200;
export const OZET_EN_FAZLA = 20000;
export const DOSYA_EN_FAZLA_ADET = 50;
export const DOSYA_ADI_EN_FAZLA = 120;
export const GONDERIM_EN_FAZLA_BAYT = 64 * 1024;
export const YEREL_EN_FAZLA_BAYT = 10 * 1024 * 1024;
export const PARCA_BAYT = 16 * 1024;
export const IS_KANITI_ZORLUK = 4;
export const IS_KANITI_DENEME_SINIRI = 20_000_000;
export const BILDIRIM_ETIKETI = 'ajan-raporu';
export const YORUM_EN_FAZLA_KARAKTER = 60000;
export const UUID_DESENI = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SHA256_DESENI = /^[0-9a-f]{64}$/;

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

// PEM bloğu: en çok 100 başlıkta gövde aranır (bellek/CPU karesel büyümesin), artan başlıklar yalnız maskelenir.
function pemMaskele(metin) {
  if (!metin.includes('PRIVATE KEY-----')) return metin;
  const baslar = [];
  const desen = /-----BEGIN [A-Z ]{0,40}PRIVATE KEY-----/g;
  let eslesme;
  while (baslar.length < 100 && (eslesme = desen.exec(metin))) baslar.push({ bas: eslesme.index, son: eslesme.index + eslesme[0].length });
  let cikti = '';
  let i = 0;
  for (const { bas, son } of baslar) {
    if (bas < i) continue;
    cikti += metin.slice(i, bas);
    const aralik = metin.slice(son, son + 20000);
    const sonYerel = aralik.search(/-----END [A-Z ]{0,40}PRIVATE KEY-----/);
    if (sonYerel >= 0) {
      const sonEslesme = /^-----END [A-Z ]{0,40}PRIVATE KEY-----/.exec(aralik.slice(sonYerel));
      cikti += '[MASKELI]';
      i = son + sonYerel + sonEslesme[0].length;
    } else {
      cikti += '[MASKELI-BASLIK]';
      i = son;
    }
  }
  cikti += metin.slice(i);
  return cikti.replace(/-----BEGIN [A-Z ]{0,40}PRIVATE KEY-----/g, '[MASKELI]');
}

export function metinMaskele(metin, { evKullanici = true } = {}) {
  let sonuc = String(metin ?? '');
  // Bilinen token biçimleri tek geçişte; JWT, PEM ve ad-değer biçimleri ayrı ele alınır.
  sonuc = sonuc.replace(/\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,}|sk-[A-Za-z0-9_-]{20,}|(?:AKIA|ASIA)[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,})\b/g, '[MASKELI]');
  sonuc = pemMaskele(sonuc);
  sonuc = jwtMaskele(sonuc);
  sonuc = sonuc.replace(/\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{16,}/gi, '[MASKELI]');
  // access_token, api_secret, secret_key gibi adlar ve JSON kaçışlı \"password\":\"...\" biçimi de yakalanır.
  sonuc = sonuc.replace(/([A-Za-z0-9_.-]{0,32}(?:token|parola|password|passwd|sifre|şifre|secret|api[_-]?key|credential|authorization)[A-Za-z0-9_.-]{0,32})(\s*(?:\\?["'])?\s*[:=]\s*(?:\\?["'])?)([^\s"',;}\\]{4,})/gi, '$1$2[MASKELI]');
  // URL kullanıcı bilgisi: niceleyiciler sınırlı; sınırsız olsa uzun düz metinde geri izleme karesel olurdu.
  sonuc = sonuc.replace(/([a-z][a-z0-9+.-]{0,20}:(?:\\?\/){2})(?:[^/\s:@]{1,80}:[^/\s@]{1,160}|[^/\s:@]{1,160})@/gi, '$1[MASKELI]@');
  if (evKullanici) {
    sonuc = sonuc.replace(/([A-Za-z]:[\\/]Users[\\/])[^\\/:*?"<>|\s]+/g, '$1~');
    sonuc = sonuc.replace(/\/(Users|home)\/[^/\s]+/g, '/$1/~');
  }
  return sonuc;
}

// Yapısal ikinci geçiş: her metin değeri maskelenir; JSON dizgisine uygulanan desenlerin kaçış sorunu oluşmaz.
export function degerMaskele(deger, secenek) {
  if (typeof deger === 'string') return metinMaskele(deger, secenek);
  if (Array.isArray(deger)) return deger.map((oge) => degerMaskele(oge, secenek));
  if (deger && typeof deger === 'object') {
    const cikti = {};
    for (const [anahtar, oge] of Object.entries(deger)) cikti[anahtar] = degerMaskele(oge, secenek);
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

export function imzaIsareti(imza) {
  return '<!-- agents-tr-rapor imza=' + imza + ' -->';
}

export function imzaBul(metin) {
  const eslesme = /<!-- agents-tr-rapor imza=([0-9a-f]{16}) -->\s*$/.exec(String(metin || ''));
  return eslesme ? eslesme[1] : '';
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
