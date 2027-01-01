// Qoder CLI adaptörü: düz metin yanıt ve çıkış koduyla başarı ölçütü.
import { ayristirilamadi, kuyruk, metinVar, sonuc } from './ortak.mjs';

export const QODER_NOTU = 'düz metin; başarı ölçütü yalnız çıkış kodu ve boş yanıt (doğrulanmalı)';

// qodercli: düz metin; başarı için çıkışın sıfır ve yanıtın dolu olması birlikte aranır.
function qodercliOku(cikti) {
  const notlar = [QODER_NOTU];
  if (cikti.cikisKodu !== 0) return sonuc('hata', { hata: kuyruk(cikti.stderr) || `çıkış kodu ${String(cikti.cikisKodu)}`, notlar });
  if (!metinVar(cikti.stdout)) return ayristirilamadi('yanıt boş', cikti, notlar);
  return sonuc('basarili', { yanit: cikti.stdout.trim(), notlar });
}

export default {
  komutlar: ['qodercli', 'qoder'],
  beklenenBayraklar: ['-p'],
  bagislar: [],
  kur: ({ sariliIstek }) => ['-p', sariliIstek],
  beceri: { ad: 'qodercli-ikinci-gorus', etiket: 'Qoder CLI (`qodercli`)', not: 'Düz metin yanıt döner; salt okunurluk isteği saran metinle sağlanır.' },
  oku: qodercliOku
};
