// Antigravity CLI (agy) adaptörü: bayraklar, bilinen yazma ve zarf çözümlemesi.
import { HATA_SINIRI, ayristirilamadi, gizle, hataMetni, jsonCoz, metinVar, nesneMi, sonuc } from './ortak.mjs';

// agy: BOM atılır, süslü parantezle başlayan son geçerli zarf alınır; başsız izin reddi anlamlı hata, SUCCESS ve dolu response başarı, öteki her durum hatadır.
function zarfAdaylari(stdout) {
  return stdout.replace(/^\uFEFF/, '').split(/\r?\n/).map((parca) => parca.trim()).filter((parca) => parca.startsWith('{'));
}

function zarfBul(stdout) {
  const adaylar = zarfAdaylari(stdout);
  for (let i = adaylar.length - 1; i >= 0; i--) {
    const coz = jsonCoz(adaylar[i]);
    if (nesneMi(coz) && ['status', 'response', 'error', 'denied_actions'].some((alan) => alan in coz)) {
      return { zarf: coz, adayVar: true };
    }
  }
  return { zarf: undefined, adayVar: adaylar.length > 0 };
}

function reddedilenEylemler(zarf) {
  if (!Array.isArray(zarf.denied_actions)) return [];
  return zarf.denied_actions.map((eylem) => {
    if (typeof eylem === 'string') return eylem.trim();
    if (metinVar(eylem?.action)) return eylem.action;
    if (metinVar(eylem?.display_name)) return eylem.display_name;
    return '';
  }).filter(Boolean);
}

function izinReddiHatasi(eylem) {
  return `başsız agy izin reddi (${eylem}): çalışma dizini dışındaki dosya/araç otomatik reddedildi; isteği çalışma dizini içindeki dosyalarla sınırlayın`;
}

function agyOku(cikti) {
  const { zarf, adayVar } = zarfBul(cikti.stdout);
  if (zarf === undefined) return ayristirilamadi(adayVar ? 'JSON zarfı çözümlenemedi' : 'JSON zarfı bulunamadı', cikti);
  const reddedilen = reddedilenEylemler(zarf);
  if (reddedilen.length > 0) return sonuc('hata', { hata: izinReddiHatasi(reddedilen.join(', ')) });
  const stderrReddi = /auto-denied/i.test(cikti.stderr);
  if (zarf.status === 'SUCCESS' && metinVar(zarf.response)) {
    const notlar = stderrReddi ? ['agy stderr uyarısı: auto-denied (eylem adı zarf dışında)'] : [];
    return sonuc('basarili', { yanit: zarf.response.trim(), notlar });
  }
  if (stderrReddi) return sonuc('hata', { hata: izinReddiHatasi('bilinmeyen eylem') });
  return sonuc('hata', { hata: zarfHatasi(zarf) });
}

// Zarfın hatası: error.message, yoksa error'ın kendisi, o da yoksa durum adı; önce gizle, sonra en çok HATA_SINIRI karakter.
function zarfHatasi(zarf) {
  const secilen = [zarf.error?.message, zarf.error, `status: ${String(zarf.status)}; yanıt yok`].find((aday) => hataMetni(aday) !== '');
  return gizle(hataMetni(secilen)).slice(0, HATA_SINIRI);
}

export default {
  komutlar: ['agy'],
  beklenenBayraklar: ['-p', '--output-format', '--mode', '--print-timeout'],
  bagislar: ['.serena/'],
  kur: ({ sariliIstek, sn }) => ['-p', sariliIstek, '--output-format', 'json', '--mode', 'plan', '--print-timeout', `${sn}s`],
  beceri: { ad: 'agy-ikinci-gorus', etiket: 'Antigravity CLI (`agy`)', not: 'Salt okunur kip `--mode plan` ile koşar; çalışma dizinine `.serena/` yazabilir (bilinen yazma, ağaç değişimi sayılmaz).' },
  oku: agyOku
};
