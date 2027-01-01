// OpenCode CLI adaptörü: run bayrakları, cwd kullanımı, bilinen yazma ve JSON olay çözümlemesi.
import { ayristirilamadi, hataMetni, jsonCoz, kuyruk, metinVar, nesneMi, sonuc } from './ortak.mjs';

function opencodeHataOlayi(olaylar) {
  return olaylar.filter((olay) => nesneMi(olay) && olay.type === 'error').pop();
}

function opencodeHataMesaji(hataOlayi) {
  const ayrinti = hataMetni(hataOlayi.error?.message ?? hataOlayi.error?.data?.message ?? hataOlayi.message ?? hataOlayi.error);
  return 'opencode hatası' + (ayrinti ? ': ' + ayrinti : '');
}

function opencodeCikisHatasi(cikti) {
  const ayrinti = kuyruk(cikti.stderr) || kuyruk(cikti.stdout);
  const neden = cikti.sinyal ? 'sinyal ' + cikti.sinyal : 'çıkış kodu ' + String(cikti.cikisKodu);
  return `opencode çalıştırılamadı (${neden})${ayrinti ? ': ' + ayrinti : ''}`;
}

// opencode: satır satır JSON; hata olayı ya da sıfır dışı çıkış hatadır, metin taşıyan son olay yanıttır, hiç olay yoksa tek düz satır düz metin sayılır.
function opencodeOku(cikti) {
  const satirlar = cikti.stdout.split(/\r?\n/).map((parca) => parca.trim()).filter(Boolean);
  const olaylar = satirlar.map(jsonCoz).filter((deger) => deger !== undefined);
  const hataOlayi = opencodeHataOlayi(olaylar);
  if (hataOlayi) return sonuc('hata', { hata: opencodeHataMesaji(hataOlayi) });
  if (cikti.cikisKodu !== 0 || cikti.sinyal) return sonuc('hata', { hata: opencodeCikisHatasi(cikti) });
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
  beceri: { ad: 'opencode-ikinci-gorus', etiket: 'OpenCode CLI (`opencode`)', not: 'Salt okunur yerleşik ajan `--agent explore` ile koşar; çalışma dizinine `.serena/` yazabilir (bilinen yazma).' },
  oku: opencodeOku
};
