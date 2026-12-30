// Geri bildirim istemcisi ve aktarıcısının ortak parçaları: sabitler, sır maskeleme, parçalama, iş kanıtı, imza.
import { createHash } from 'node:crypto';

export const BILDIRIM_SURUMU = 1;
export const BASLIK_EN_FAZLA = 200;
export const OZET_EN_FAZLA = 20000;
export const DOSYA_EN_FAZLA_ADET = 50;
export const DOSYA_ADI_EN_FAZLA = 120;
export const TOPLAM_EN_FAZLA_BAYT = 2 * 1024 * 1024;
export const PARCA_BAYT = 128 * 1024;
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
  sonuc = sonuc.replace(/\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b/g, '[MASKELI]');
  sonuc = sonuc.replace(/\bgithub_pat_[A-Za-z0-9_]{22,}\b/g, '[MASKELI]');
  sonuc = sonuc.replace(/\bsk-[A-Za-z0-9_-]{20,}\b/g, '[MASKELI]');
  sonuc = sonuc.replace(/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, '[MASKELI]');
  sonuc = sonuc.replace(/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g, '[MASKELI]');
  sonuc = pemMaskele(sonuc);
  sonuc = sonuc.replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, '[MASKELI]');
  sonuc = sonuc.replace(/\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{16,}/gi, '[MASKELI]');
  // access_token, api_secret, secret_key gibi adlar ve JSON kaçışlı \"password\":\"...\" biçimi de yakalanır.
  sonuc = sonuc.replace(/([A-Za-z0-9_.-]{0,32}(?:token|parola|password|passwd|sifre|şifre|secret|api[_-]?key|credential|authorization)[A-Za-z0-9_.-]{0,32})(\s*(?:\\?["'])?\s*[:=]\s*(?:\\?["'])?)([^\s"',;}\\]{4,})/gi, '$1$2[MASKELI]');
  // URL kullanıcı bilgisi: niceleyiciler sınırlı; sınırsız olsa uzun düz metinde geri izleme karesel olurdu.
  sonuc = sonuc.replace(/([a-z][a-z0-9+.-]{0,20}:(?:\\?\/){2})[^/\s:@]{1,80}:[^/\s@]{1,160}@/gi, '$1[MASKELI]@');
  sonuc = sonuc.replace(/([a-z][a-z0-9+.-]{0,20}:(?:\\?\/){2})[^/\s:@]{1,160}@/gi, '$1[MASKELI]@');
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
