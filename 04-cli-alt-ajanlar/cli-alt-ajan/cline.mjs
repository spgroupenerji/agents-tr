// Cline CLI adaptörü: plan modu bayrakları ve NDJSON run_result çözümlemesi.
import { ayristirilamadi, jsonCoz, kuyruk, metinVar, nesneMi, sonuc } from './ortak.mjs';

export const CLINE_NOTU = 'çıktı şeması canlı doğrulanmadı';

// cline: sıfır dışı çıkış hatadır; son run_result (boş olsa bile) adaydır, o yoksa son dolu text alınır; şema canlı doğrulanmadı.
function clineOku(cikti) {
  if (cikti.cikisKodu !== 0 || cikti.sinyal) {
    const ayrinti = kuyruk(cikti.stderr) || kuyruk(cikti.stdout);
    const neden = cikti.sinyal ? 'sinyal ' + cikti.sinyal : 'çıkış kodu ' + String(cikti.cikisKodu);
    return sonuc('hata', { hata: `cline çalıştırılamadı (${neden})${ayrinti ? ': ' + ayrinti : ''}`, notlar: [CLINE_NOTU] });
  }
  const olaylar = cikti.stdout.split(/\r?\n/).map((parca) => parca.trim()).filter(Boolean).map(jsonCoz).filter(nesneMi);
  const sonucOlayi = olaylar.filter((nesne) => nesne.type === 'run_result').pop();
  if (sonucOlayi) {
    if (metinVar(sonucOlayi.text)) return sonuc('basarili', { yanit: sonucOlayi.text.trim(), notlar: [CLINE_NOTU] });
    return ayristirilamadi('run_result boş', cikti, [CLINE_NOTU]);
  }
  const secilen = olaylar.filter((nesne) => metinVar(nesne.text)).pop();
  if (secilen) return sonuc('basarili', { yanit: secilen.text.trim(), notlar: [CLINE_NOTU] });
  return ayristirilamadi('run_result ya da text satırı bulunamadı', cikti, [CLINE_NOTU]);
}

export default {
  komutlar: ['cline'],
  beklenenBayraklar: ['--json', '-c', '-p', '-t'],
  bagislar: [],
  kur: ({ sariliIstek, dizin, sn }) => [sariliIstek, '--json', '-c', dizin, '-p', '-t', String(sn)],
  beceri: { ad: 'cline-ikinci-gorus', etiket: 'Cline CLI (`cline`)', not: 'Plan modu (`-p`) ile koşar; çıktı NDJSON `run_result` satırıdır (şema canlı doğrulanmadı).' },
  oku: clineOku
};
