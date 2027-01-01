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

// Kayda, sonuca ve hata kuyruğuna giren yaygın sır kalıpları; önce maskele, sonra kes.
export const GIZLI_KALIPLAR = Object.freeze([
  [/\b(?:github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16})\b/g, '[MASKELI]'],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[MASKELI]'],
  [/(Authorization\s*[:=]\s*["']?(?:Bearer|Basic|token)\s+)[^\s"',;}]+/gi, '$1[MASKELI]'],
  [/(\b(?:Bearer|Basic)\s+)[A-Za-z0-9._~+/=-]{8,}/gi, '$1[MASKELI]'],
  [/(\b[A-Za-z0-9_-]*(?:token|secret|password|passwd|parola|credential|private[_-]?key|api[_-]?key|access[_-]?key)[A-Za-z0-9_-]*(?:\\?["'])?\s*[:=]\s*)(?:"[^"\r\n]*"|'[^'\r\n]*'|\\"[^"\r\n]*\\"|[^\s"',;}]+)/gi, '$1[MASKELI]'],
  [/([a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:)[^@\s/]+@/gi, '$1[MASKELI]@']
]);

export function gizle(metin) {
  if (typeof metin !== 'string' || metin === '') return metin;
  let sonuc = metin;
  for (const [kalip, yerine] of GIZLI_KALIPLAR) {
    kalip.lastIndex = 0;
    sonuc = sonuc.replace(kalip, yerine);
  }
  return sonuc;
}

export function kuyruk(metin) {
  return gizle(dizgi(metin)).trim().slice(-HATA_SINIRI);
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
