// OpenCode CLI adaptörü: run bayrakları, cwd kullanımı, bilinen yazma ve JSON olay çözümlemesi.
import { ayristirilamadi, jsonCoz, metinVar, nesneMi, sonuc } from './ortak.mjs';

// opencode: satır satır JSON; metin taşıyan son olay alınır, hiç olay yoksa tek düz satır düz metin sayılır.
function opencodeOku(cikti) {
  const satirlar = cikti.stdout.split(/\r?\n/).map((parca) => parca.trim()).filter(Boolean);
  const olaylar = satirlar.map(jsonCoz).filter((deger) => deger !== undefined);
  const son = olaylar.filter((olay) => nesneMi(olay) && (metinVar(olay.part?.text) || metinVar(olay.text))).pop();
  if (son) return sonuc('basarili', { yanit: (metinVar(son.part?.text) ? son.part.text : son.text).trim() });
  if (olaylar.length === 0 && satirlar.length === 1) return sonuc('basarili', { yanit: satirlar[0], notlar: ['JSON olayı bulunamadı; düz metin alındı'] });
  return ayristirilamadi('JSON metin olayı bulunamadı', cikti);
}

export default {
  komutlar: ['opencode'],
  beklenenBayraklar: ['--format', '--agent'],
  yardimArgumanlari: ['run', '--help'],
  bagislar: ['.serena/'],
  kur: ({ sariliIstek }) => ['run', sariliIstek, '--format', 'json', '--agent', 'explore'],
  beceri: { ad: 'opencode-ikinci-gorus', etiket: 'OpenCode CLI (`opencode`)', not: 'Salt okunur yerleşik ajan `--agent explore` ile koşar.' },
  oku: opencodeOku
};
