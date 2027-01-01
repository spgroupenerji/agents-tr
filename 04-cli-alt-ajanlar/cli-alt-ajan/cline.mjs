// Cline CLI adaptörü: plan modu bayrakları ve NDJSON run_result çözümlemesi.
import { ayristirilamadi, jsonCoz, metinVar, nesneMi, sonuc } from './ortak.mjs';

export const CLINE_NOTU = 'çıktı şeması canlı doğrulanmadı';

// cline: satır satır JSON; son run_result'un text alanı, yoksa son dolu text (şema canlı doğrulanmadı, not düşer).
function clineOku(cikti) {
  const metinler = cikti.stdout.split(/\r?\n/).map((parca) => parca.trim()).filter(Boolean).map(jsonCoz)
    .filter((deger) => nesneMi(deger) && metinVar(deger.text));
  const secilen = metinler.filter((nesne) => nesne.type === 'run_result').pop() ?? metinler.pop();
  if (secilen) return sonuc('basarili', { yanit: secilen.text.trim(), notlar: [CLINE_NOTU] });
  return ayristirilamadi('run_result ya da text satırı bulunamadı', cikti, [CLINE_NOTU]);
}

export default {
  komutlar: ['cline'],
  beklenenBayraklar: ['--json', '-c', '-p', '-t'],
  bagislar: [],
  kur: ({ sariliIstek, dizin, sn }) => [sariliIstek, '--json', '-c', dizin, '-p', '-t', String(sn)],
  beceri: { ad: 'cline-ikinci-gorus', etiket: 'Cline CLI (`cline`)', not: 'Plan modu (`-p`) ile koşar; çıktı NDJSON `run_result` satırıdır.' },
  oku: clineOku
};
