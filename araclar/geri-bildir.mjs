// Ajan geri bildirimi: raporu kurar, yerel tam kopyayı yazar, onayla aktarıcıya parçalı gönderir; olmazsa yedek bağlantı verir.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  BASLIK_EN_FAZLA, BILDIRIM_SURUMU, DOSYA_EN_FAZLA_ADET, GONDERIM_EN_FAZLA_BAYT, IS_KANITI_ZORLUK, IS_KANITI_ZORLUK_EN_FAZLA,
  OZET_EN_FAZLA, PARCA_BAYT, SORUMLULUK_REDDI, YEREL_EN_FAZLA_BAYT, baslikGosterimTemizle, baslikTemizle, dosyaAdiTemizle,
  imzaHesapla, isKanatiBul, kodBlogu, kodluHata, metinKirp, metinMarkdownKacisla, metinMaskele, ortamDogrula, parcalaraBol,
  sha256Hex, uuidTemizle
} from './geri-bildir-ortak.mjs';

export const VARSAYILAN_SUNUCU = 'https://agents-tr-geri-bildir.spgroup-enerji.workers.dev';
export const VARSAYILAN_DEPO = 'spgroupenerji/agents-tr';
export const ISTEK_ZAMAN_ASIMI_MS = 20000;
export const DENEME_SAYISI = 3;
export const ISLENIYOR_DENEME_SAYISI = 6;

export function ayarOku(ev = os.homedir()) {
  try {
    const ayar = JSON.parse(fs.readFileSync(path.join(ev, '.agents', 'agents-tr', 'geri-bildir.json'), 'utf8'));
    return ayar && typeof ayar === 'object' && !Array.isArray(ayar) ? ayar : {};
  } catch { /* ayar dosyası yok ya da okunamıyor: boş ayarla devam edilir */ }
  return {};
}

export function sunucuAdresi({ bayrak = '', ev = os.homedir(), env = process.env } = {}) {
  const temizle = (deger) => String(deger || '').trim().replace(/\/+$/, '');
  if (temizle(bayrak)) return temizle(bayrak);
  if (temizle(env.AGENTS_TR_GERI_BILDIR_SUNUCU)) return temizle(env.AGENTS_TR_GERI_BILDIR_SUNUCU);
  return temizle(ayarOku(ev).sunucu) || VARSAYILAN_SUNUCU;
}

export function ortamTopla({ surum = '', simdi = new Date() } = {}) {
  return {
    isletimSistemi: os.platform() + ' ' + os.release(), mimari: os.arch(),
    node: process.versions.node, agentsTr: surum, zaman: simdi.toISOString()
  };
}

export function raporOlustur({ baslik = '', ozet = '', dosyalar = [], ortam = {}, id = randomUUID(), simdi = new Date(), evKullanici = true } = {}) {
  const ozetTemiz = metinKirp(metinMaskele(String(ozet || ''), { evKullanici }), OZET_EN_FAZLA);
  let baslikTemiz = baslikTemizle(metinMaskele(String(baslik || '').trim(), { evKullanici }));
  if (!baslikTemiz) baslikTemiz = metinKirp(baslikTemizle(ozetTemiz.split('\n')[0] || 'Ajan raporu'), 80) || 'Ajan raporu';
  if (dosyalar.length > DOSYA_EN_FAZLA_ADET) throw new Error('dosya sayısı sınırı aşıldı: ' + DOSYA_EN_FAZLA_ADET);
  const temizDosyalar = dosyalar.map((d) => ({
    ad: dosyaAdiTemizle(metinMaskele(path.basename(String(d.ad || 'dosya')), { evKullanici })),
    icerik: metinMaskele(String(d.icerik ?? ''), { evKullanici })
  }));
  const ortamTemiz = ortamDogrula(ortam);
  const kimlik = uuidTemizle(id);
  const rapor = {
    surum: BILDIRIM_SURUMU, id: kimlik, damga: simdi.toISOString(), baslik: baslikTemiz, ozet: ozetTemiz,
    ortam: ortamTemiz, dosyalar: temizDosyalar, imza: imzaHesapla(baslikTemiz + '\n' + ozetTemiz)
  };
  const ham = Buffer.from(JSON.stringify(rapor), 'utf8');
  const toplamSha256 = sha256Hex(ham);
  // Gönderim sınırı aşılırsa rapor yine kurulur; istemci tam kopyayı yerelde tutar, ağa çıkmaz.
  if (ham.length > GONDERIM_EN_FAZLA_BAYT) return { rapor, ham, parcalar: [], toplamSha256, baslat: null };
  const parcalar = parcalaraBol(ham);
  const baslat = {
    surum: BILDIRIM_SURUMU, id: kimlik, baslik: rapor.baslik, ozet: rapor.ozet, ortam: rapor.ortam,
    dosyalar: temizDosyalar.map((d) => ({ ad: d.ad, boyut: Buffer.byteLength(d.icerik, 'utf8'), sha256: sha256Hex(Buffer.from(d.icerik, 'utf8')) })),
    toplamBayt: ham.length, toplamSha256, parcaSayisi: parcalar.length
  };
  return { rapor, ham, parcalar, toplamSha256, baslat };
}

export function raporMarkdown(rapor) {
  const satirlar = [
    '# Ajan raporu', '',
    '> **Güvenilmeyen içerik — sorumluluk reddi:** ' + SORUMLULUK_REDDI, '',
    'Kimlik: ' + rapor.id + ' · Tarih: ' + rapor.damga + ' · İmza: ' + rapor.imza, '',
    '## Başlık', '', kodBlogu(rapor.baslik), '',
    '## Özet', '', kodBlogu(rapor.ozet || '(özet yok — belirti, beklenen sonuç ve tekrar adımları eklenmemiş)'), '',
    '## Ortam', '', kodBlogu(Object.entries(rapor.ortam || {}).map(([k, v]) => k + ': ' + v).join('\n') || '(yok)'), '',
    '## Dosyalar', ''
  ];
  if (!rapor.dosyalar.length) satirlar.push('(dosya yok)');
  for (const d of rapor.dosyalar) {
    satirlar.push('### ' + metinMarkdownKacisla(d.ad) + ' (' + Buffer.byteLength(d.icerik, 'utf8') + ' bayt)', '', kodBlogu(d.icerik), '');
  }
  return satirlar.join('\n') + '\n';
}

export function yerelYaz(dizin, rapor, ham) {
  fs.mkdirSync(dizin, { recursive: true });
  const ad = rapor.damga.replace(/[:.]/g, '-') + '_' + rapor.id.slice(0, 8);
  const jsonYolu = path.join(dizin, ad + '.json');
  const mdYolu = path.join(dizin, ad + '.md');
  fs.writeFileSync(jsonYolu, ham);
  fs.writeFileSync(mdYolu, raporMarkdown(rapor), 'utf8');
  return { jsonYolu, mdYolu };
}

function depoYolu(depo) {
  const temiz = String(depo || '').replace(/^\/+|\/+$/g, '');
  const parca = temiz.split('/');
  if (parca.length !== 2 || parca.some((p) => p === '.' || p === '..') || !/^[A-Za-z0-9_.-]{1,100}$/.test(parca[0]) || !/^[A-Za-z0-9_.-]{1,100}$/.test(parca[1])) return VARSAYILAN_DEPO;
  return temiz;
}

export function onHazirBaglanti({ depo = VARSAYILAN_DEPO, baslik = '', ozet = '' } = {}) {
  const url = 'https://github.com/' + depoYolu(depo) + '/issues/new';
  const ozetGuvenli = kodBlogu(metinKirp(String(ozet || ''), 1000));
  const govde = '> **Güvenilmeyen içerik — sorumluluk reddi:** ' + SORUMLULUK_REDDI + '\n\n' + ozetGuvenli + '\n\nTam rapor yerel dosyada; ekte/yanıtta paylaşılır. (agents-tr geri-bildir)';
  const sorgu = new URLSearchParams({ title: ('[ajan-raporu] ' + baslikGosterimTemizle(baslik)).slice(0, BASLIK_EN_FAZLA + 14), body: metinKirp(govde, 2600) });
  return url + '?' + sorgu.toString();
}

async function tekIstek(bag, url, { yontem = 'GET', govde } = {}) {
  const denetleyici = new AbortController();
  const zaman = setTimeout(() => denetleyici.abort(), ISTEK_ZAMAN_ASIMI_MS);
  try {
    const yanit = await bag.fetch(url, {
      method: yontem, signal: denetleyici.signal,
      headers: govde !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: govde !== undefined ? JSON.stringify(govde) : undefined
    });
    const metin = await yanit.text();
    let veri = null;
    try { veri = metin ? JSON.parse(metin) : null; } catch { veri = null; }
    if (yanit.ok) return veri;
    const mesaj = (veri && veri.hata && veri.hata.mesaj) || ('HTTP ' + yanit.status);
    const kod = (veri && veri.hata && veri.hata.kod) || 'http';
    const e = kodluHata(yanit.status, kod, mesaj);
    e.yenidenDenenir = yanit.status >= 500 || yanit.status === 429 || kod === 'isleniyor';
    throw e;
  } finally {
    clearTimeout(zaman);
  }
}

function yenidenDenenirMi(e) {
  return !e || !e.kod || e.yenidenDenenir === true;
}

function denemeSiniri(e) {
  return e && e.kod === 'isleniyor' ? ISLENIYOR_DENEME_SAYISI : DENEME_SAYISI;
}

function beklemeSuresi(e, deneme) {
  if (e && e.kod === 'isleniyor') return Math.min(4000, 500 * 2 ** (deneme - 1));
  return 300 * 2 ** (deneme - 1);
}

async function istekAt(bag, url, secenek = {}) {
  let sonHata;
  for (let deneme = 1; ; deneme++) {
    try { return await tekIstek(bag, url, secenek); } catch (e) {
      if (!yenidenDenenirMi(e)) throw e;
      sonHata = e;
    }
    if (deneme >= denemeSiniri(sonHata)) break;
    await bag.bekle(beklemeSuresi(sonHata, deneme));
  }
  throw sonHata || kodluHata(0, 'ag', 'aktarıcıya ulaşılamadı');
}

function bagimlilikAl(bagimlilik = {}) {
  return {
    fetch: bagimlilik.fetch || globalThis.fetch,
    bekle: bagimlilik.bekle || ((ms) => new Promise((coz) => setTimeout(coz, ms)))
  };
}

export async function bilgiAl(sunucu, bagimlilik = {}) {
  const bilgi = await istekAt(bagimlilikAl(bagimlilik), String(sunucu).replace(/\/+$/, '') + '/bilgi');
  if (!bilgi || bilgi.surum !== BILDIRIM_SURUMU) throw kodluHata(0, 'surum', 'aktarıcı sürümü uyumsuz');
  return bilgi;
}

export async function raporGonder({ sunucu, parca, bilgi = null, bagimlilik = {} } = {}) {
  const bag = bagimlilikAl(bagimlilik);
  const kok = String(sunucu || '').replace(/\/+$/, '');
  const bilgiVerisi = bilgi || await bilgiAl(kok, bag);
  if (bilgiVerisi.parcaBayt !== PARCA_BAYT) throw kodluHata(0, 'surum', 'aktarıcı parça boyu uyumsuz');
  const sunucuEnFazla = Number(bilgiVerisi.enFazlaBayt);
  if (Number.isFinite(sunucuEnFazla) && sunucuEnFazla > 0 && parca.ham.length > sunucuEnFazla) {
    throw kodluHata(0, 'boyut', 'rapor aktarıcı sınırını aşıyor (en çok ' + sunucuEnFazla + ' bayt)');
  }
  const zorluk = bilgiVerisi.isKanitiZorluk === undefined ? IS_KANITI_ZORLUK : bilgiVerisi.isKanitiZorluk;
  if (!Number.isInteger(zorluk) || zorluk < 1 || zorluk > IS_KANITI_ZORLUK_EN_FAZLA) throw kodluHata(0, 'surum', 'aktarıcı iş kanıtı zorluğu geçersiz');
  const iskanat = isKanatiBul(parca.rapor.id, zorluk);
  await istekAt(bag, kok + '/rapor/baslat', { yontem: 'POST', govde: { ...parca.baslat, iskanat } });
  for (let i = 0; i < parca.parcalar.length; i++) {
    await istekAt(bag, kok + '/rapor/parca', {
      yontem: 'POST',
      govde: { id: parca.rapor.id, sira: i, sha256: sha256Hex(parca.parcalar[i]), veri: parca.parcalar[i].toString('base64') }
    });
  }
  const sonuc = await istekAt(bag, kok + '/rapor/tamamla', { yontem: 'POST', govde: { id: parca.rapor.id } });
  if (!sonuc || typeof sonuc.url !== 'string') throw kodluHata(0, 'yanit', 'aktarıcı yanıtı geçersiz');
  return sonuc;
}

function surumOku(ev) {
  try { return fs.readFileSync(path.join(ev, '.agents', 'agents-tr', 'surum.txt'), 'utf8').trim(); } catch { return ''; }
}

function girdiBoyutuDogrula(toplam, yol) {
  if (toplam > YEREL_EN_FAZLA_BAYT) throw kodluHata(1, 'boyut', 'yerel rapor girdisi sınırı aşıyor (en çok ' + YEREL_EN_FAZLA_BAYT + ' bayt): ' + yol);
}

function raporGirdisiOku(secenek) {
  let toplam = 0;
  const girdiDosyalar = secenek.dosyalar || [];
  if (girdiDosyalar.length > DOSYA_EN_FAZLA_ADET) {
    throw kodluHata(1, 'dosya', 'dosya sayısı sınırı aşıldı: ' + DOSYA_EN_FAZLA_ADET);
  }
  const dosyalar = girdiDosyalar.map((yol) => {
    let boyut;
    try { boyut = fs.statSync(yol).size; } catch (e) {
      throw kodluHata(1, 'dosya', 'dosya okunamadı: ' + yol + ' (' + (e instanceof Error ? e.message : String(e)) + ')');
    }
    toplam += boyut;
    girdiBoyutuDogrula(toplam, yol);
    try { return { ad: path.basename(yol), icerik: fs.readFileSync(yol, 'utf8') }; } catch (e) {
      throw kodluHata(1, 'dosya', 'dosya okunamadı: ' + yol + ' (' + (e instanceof Error ? e.message : String(e)) + ')');
    }
  });
  let ozet = String(secenek.ozet || '');
  if (secenek.ozetDosya) {
    let boyut;
    try { boyut = fs.statSync(secenek.ozetDosya).size; } catch { throw kodluHata(1, 'ozet', 'özet dosyası okunamadı: ' + secenek.ozetDosya); }
    toplam += boyut;
    girdiBoyutuDogrula(toplam, secenek.ozetDosya);
    try { ozet = fs.readFileSync(secenek.ozetDosya, 'utf8'); } catch { throw kodluHata(1, 'ozet', 'özet dosyası okunamadı: ' + secenek.ozetDosya); }
  }
  return { dosyalar, ozet };
}

function sonucKur(ortak, { kod, durum, neden = '', url = '', yorum = false, ek = [] }) {
  const satirlar = [...ortak.satirlar, ...ek.map((s) => '  ' + s)];
  if (neden && kod !== 0) satirlar.push('  ' + (durum === 'gonderilmedi' ? 'gönderilmedi: ' : 'hata: ') + neden);
  if (url) satirlar.push('  gönderildi: ' + url + (yorum ? ' (mevcut soruna yorum eklendi)' : ''));
  satirlar.push('  hazır bağlantı: ' + ortak.baglanti);
  return { kod, durum, neden, url, yorum, yerel: ortak.jsonYolu, baglanti: ortak.baglanti, metin: satirlar.join('\n') };
}

async function gonderimYap({ secenek, parca, ortak, sunucu, sor, bagimlilik }) {
  if (secenek.hazirla === true) return sonucKur(ortak, { kod: 0, durum: 'hazir' });
  if (!sunucu) return sonucKur(ortak, { kod: 2, durum: 'gonderilmedi', neden: 'aktarıcı adresi tanımsız (--sunucu ya da ~/.agents/agents-tr/geri-bildir.json)' });
  const onay = secenek.onay === true;
  if (!onay && typeof sor !== 'function') return sonucKur(ortak, { kod: 2, durum: 'gonderilmedi', neden: 'onay yok: --onay verin ya da uçbirimde açın' });
  if (!onay) {
    // Onay ağ çağrısından önce alınır; reddedilen raporda hiçbir istek çıkmaz.
    const cevap = await sor('Rapor herkese açık bir GitHub sorununda yayınlanacak (ham loglar aktarıcı ayarına göre özel depoda ya da sorun yorumlarında tutulur). ' + SORUMLULUK_REDDI + ' Gönderilsin mi? (e/H) ');
    if (!/^e(vet)?$/i.test(String(cevap || '').trim())) return sonucKur(ortak, { kod: 2, durum: 'gonderilmedi', neden: 'onaylanmadı' });
  }
  let bilgi;
  try { bilgi = await bilgiAl(sunucu, bagimlilik); } catch (e) {
    return sonucKur(ortak, { kod: 1, durum: 'hata', neden: 'aktarıcıya ulaşılamadı: ' + (e instanceof Error ? e.message : String(e)) });
  }
  const gizlilik = bilgi.gizliDepo
    ? 'gizlilik: ham loglar özel depoda saklanır; sorun özeti herkese açıktır'
    : 'gizlilik: tam rapor herkese açık sorun yorumlarında yayınlanır';
  try {
    const sonuc = await raporGonder({ sunucu, parca, bilgi, bagimlilik });
    return sonucKur(ortak, { kod: 0, durum: 'gonderildi', url: sonuc.url, yorum: sonuc.yorum === true, ek: [gizlilik] });
  } catch (e) {
    return sonucKur(ortak, { kod: 1, durum: 'hata', neden: 'gönderilemedi: ' + (e instanceof Error ? e.message : String(e)), ek: [gizlilik] });
  }
}

export async function geriBildirCalistir(secenek = {}, calisma = {}) {
  const ev = secenek.ev || os.homedir();
  let girdi;
  try { girdi = raporGirdisiOku(secenek); } catch (e) {
    const neden = e instanceof Error ? e.message : String(e);
    return { kod: 1, durum: 'hata', neden, url: '', yorum: false, yerel: '', baglanti: '', metin: neden };
  }
  let parca;
  try {
    parca = raporOlustur({ baslik: secenek.konu || '', ozet: girdi.ozet, dosyalar: girdi.dosyalar, ortam: ortamTopla({ surum: surumOku(ev) }), id: secenek.id, simdi: secenek.simdi });
  } catch (e) {
    const neden = 'rapor kurulamadı: ' + (e instanceof Error ? e.message : String(e));
    return { kod: 1, durum: 'hata', neden, url: '', yorum: false, yerel: '', baglanti: '', metin: neden };
  }
  const dizin = secenek.dizin || path.join(ev, '.agents', 'agents-tr', 'geri-bildir');
  const { jsonYolu } = yerelYaz(dizin, parca.rapor, parca.ham);
  const baglanti = onHazirBaglanti({ depo: secenek.depo || process.env.AGENTS_TR_GERI_BILDIR_DEPO || ayarOku(ev).depo || VARSAYILAN_DEPO, baslik: parca.rapor.baslik, ozet: parca.rapor.ozet });
  const sunucu = sunucuAdresi({ bayrak: secenek.sunucu || '', ev });
  const ortak = {
    jsonYolu, baglanti,
    satirlar: [
      'Ajan raporu hazır: ' + parca.rapor.baslik,
      '  dosya: ' + parca.rapor.dosyalar.length + ' (en çok ' + DOSYA_EN_FAZLA_ADET + ') · boyut: ' + parca.ham.length + ' bayt'
        + (parca.baslat ? ' · parça: ' + parca.parcalar.length : ' · gönderim sınırı: ' + GONDERIM_EN_FAZLA_BAYT + ' bayt'),
      '  yerel kopya: ' + jsonYolu,
      '  aktarıcı: ' + (sunucu || 'tanımsız'),
      '  sınır: gönderim ' + GONDERIM_EN_FAZLA_BAYT + ' bayt · dosya ' + DOSYA_EN_FAZLA_ADET + ' · yerel girdi ' + YEREL_EN_FAZLA_BAYT + ' bayt · başlık ' + BASLIK_EN_FAZLA + ' · özet ' + OZET_EN_FAZLA,
      '  sorumluluk: rapor gönüllüdür, herkese açık yayınlanabilir; gizli bilgi veya kişisel veri içermemeli'
    ]
  };
  if (!girdi.ozet.trim()) ortak.satirlar.push('  uyarı: özet boş; belirti, beklenen sonuç ve tekrar adımlarını --ozet ile ekleyin');
  if (!parca.baslat) {
    return sonucKur(ortak, {
      kod: 2, durum: 'gonderilmedi',
      neden: 'rapor boyutu ' + parca.ham.length + ' bayt; gönderim sınırı ' + GONDERIM_EN_FAZLA_BAYT + ' bayt; tam kopya yerelde ve hazır bağlantıda'
    });
  }
  return gonderimYap({ secenek, parca, ortak, sunucu, sor: calisma.sor, bagimlilik: bagimlilikAl(calisma) });
}