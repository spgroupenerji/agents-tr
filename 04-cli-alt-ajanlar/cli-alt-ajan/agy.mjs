// Antigravity CLI (agy) adaptörü: bayraklar, bilinen yazma ve zarf çözümlemesi.
import { HATA_SINIRI, ayristirilamadi, hataMetni, jsonCoz, metinVar, nesneMi, sonuc } from './ortak.mjs';

// agy: BOM atılır, süslü parantezle başlayan son satır zarftır; başsız izin reddi anlamlı hata, SUCCESS ve dolu response başarı, öteki her durum hatadır.
function agyOku(cikti) {
  const satir = cikti.stdout.replace(/^\uFEFF/, '').split(/\r?\n/).map((parca) => parca.trim()).filter((parca) => parca.startsWith('{')).pop();
  if (satir === undefined) return ayristirilamadi('JSON zarfı bulunamadı', cikti);
  const zarf = jsonCoz(satir);
  if (!nesneMi(zarf)) return ayristirilamadi('JSON zarfı çözümlenemedi', cikti);
  const reddedilen = Array.isArray(zarf.denied_actions)
    ? zarf.denied_actions.map((eylem) => (typeof eylem === 'string' ? eylem.trim() : metinVar(eylem?.action) ? eylem.action : metinVar(eylem?.display_name) ? eylem.display_name : '')).filter(Boolean)
    : [];
  if (reddedilen.length > 0 || /auto-denied/i.test(cikti.stderr)) {
    const eylem = reddedilen.length > 0 ? reddedilen.join(', ') : 'read_file';
    return sonuc('hata', { hata: `başsız agy izin reddi (${eylem}): çalışma dizini dışındaki dosya/araç otomatik reddedildi; isteği çalışma dizini içindeki dosyalarla sınırlayın` });
  }
  if (zarf.status === 'SUCCESS' && metinVar(zarf.response)) return sonuc('basarili', { yanit: zarf.response.trim() });
  return sonuc('hata', { hata: zarfHatasi(zarf) });
}

// Zarfın hatası: error.message, yoksa error'ın kendisi, o da yoksa durum adı; en çok HATA_SINIRI karakter.
function zarfHatasi(zarf) {
  const secilen = [zarf.error?.message, zarf.error, `status: ${String(zarf.status)}; yanıt yok`].find((aday) => hataMetni(aday) !== '');
  return hataMetni(secilen).slice(0, HATA_SINIRI);
}

export default {
  komutlar: ['agy'],
  beklenenBayraklar: ['-p', '--output-format', '--mode', '--print-timeout'],
  bagislar: ['.serena/'],
  kur: ({ sariliIstek, sn }) => ['-p', sariliIstek, '--output-format', 'json', '--mode', 'plan', '--print-timeout', `${sn}s`],
  beceri: { ad: 'agy-ikinci-gorus', etiket: 'Antigravity CLI (`agy`)', not: 'Salt okunur kip `--mode plan` ile koşar; çalışma dizinine `.serena/` yazabilir (bilinen yazma, ağaç değişimi sayılmaz).' },
  oku: agyOku
};
