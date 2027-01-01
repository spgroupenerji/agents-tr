// CLI adaptörleri ile çekirdeğin ortak yardımcıları; her adaptör yalnız kendi dosyasıyla bunu içe alır.
export const HATA_SINIRI = 500;

export function sonuc(durum, { yanit = '', hata = '', notlar = [] } = {}) {
  return { durum, yanit, hata, notlar };
}

// Hata değerini okunur dizgiye çevirir: dizgi kırpılır, Error iletisi alınır, başka değer JSON olarak yazılır.
export function hataMetni(deger) {
  if (typeof deger === 'string') return deger.trim();
  if (deger instanceof Error) return deger.message;
  if (deger === undefined || deger === null) return '';
  return JSON.stringify(deger) ?? '';
}

export function kuyruk(metin) {
  return dizgi(metin).trim().slice(-HATA_SINIRI);
}

export function jsonCoz(satir) {
  try {
    return JSON.parse(satir);
  } catch {
    return undefined;
  }
}

export function metinVar(deger) {
  return typeof deger === 'string' && deger.trim() !== '';
}

export function nesneMi(deger) {
  return deger !== null && typeof deger === 'object';
}

export function dizgi(deger) {
  return typeof deger === 'string' ? deger : '';
}

// Ayrıştırılamayan çıktı: neden, çıkış kodu ve stderr kuyruğu (yoksa stdout kuyruğu) kullanıcıya yol gösterir.
export function ayristirilamadi(neden, cikti, notlar = []) {
  const ayrinti = kuyruk(cikti.stderr) || kuyruk(cikti.stdout);
  return sonuc('ayristirilamadi', { hata: `${neden} (çıkış kodu ${String(cikti.cikisKodu)})${ayrinti ? ': ' + ayrinti : ''}`, notlar });
}
