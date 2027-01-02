#!/usr/bin/env node
// Proje bölümlerini tek komutla listeler, planlar, kurar, denetler ve kaldırır: bölüm kayıt defteri
// (proje-kur/bolumler.json) + katalog kayıtları + bölüm paketleri üzerinden `--secim hepsi|hic|ad,ad`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { katalogOku, kayitBul, planCikar, kur, durum, kaldir, temizle } from './proje-kur.mjs';
import { PAKETLER_KOKU, depoKoku, manifestOku, manifestKayitTuru, manifestPaketOku, paketYukle, paketKaldir, paketleriTemizle } from './skills-yukle.mjs';

const ARAC_KOKU = path.dirname(fs.realpathSync(fileURLToPath(import.meta.url)));
export const PROJE_KUR_KOKU = path.join(ARAC_KOKU, 'proje-kur');
export const BOLUMLER_YOLU = path.join(PROJE_KUR_KOKU, 'bolumler.json');
export const SECIM_YARDIM = 'hepsi | hic | ad,ad (katalog adı/takma adı, bölüm paketi adı ya da paket beceri adı)';
export const KULLANIM = [
  'Kullanım: agents-tr proje <alt komut> [seçenekler]',
  '  liste   [--bolum <no,no>]                                      bölümler, katalog kayıtları, paketler ve dışlananlar',
  '  plan    --bolum <no,no> [--secim <hepsi|hic|ad,ad>] --proje <dizin> --platform <p>   yazmadan plan',
  '  kur     --bolum <no,no> --secim <hepsi|hic|ad,ad> --proje <dizin> --platform <p> [--guncelle] [--lisans-onayi]',
  '  durum   --proje <dizin> --platform <p>                          proje kayıtları ve doğrulama durumu',
  '  kaldir  <ad...> --proje <dizin> --platform <p>                  kayıtlı katalog kaydını ya da paketi kaldırır',
  '  temizle --proje <dizin> --platform <p> [--kuru-calisma]         proje kayıtlarının tümünü geri alır (artık temizliği)'
].join('\n');
const KAYIT_ALT_KOMUTLARI = Object.freeze(['plan', 'kur', 'durum', 'kaldir', 'temizle']);
const ETIKET = (dizi) => (dizi || []).join(', ') || '(yok)';

function bolumGlobalAlanlariniDogrula(b) {
  if (b.globalOpsiyonel !== undefined && (typeof b.globalOpsiyonel !== 'string' || !b.globalOpsiyonel.trim())) throw new Error('bölüm globalOpsiyonel metin olmalı: ' + b.no);
  if (b.globalBeceriler !== undefined && (!Array.isArray(b.globalBeceriler) || b.globalBeceriler.some((s) => typeof s !== 'string' || !s.trim()))) throw new Error('bölüm globalBeceriler dizisi boş olmayan metinler taşır: ' + b.no);
}

function metinDizisiMi(deger) {
  return Array.isArray(deger) && deger.every((s) => typeof s === 'string' && s.trim());
}

function ekPaketleriDogrula(b, gorulen) {
  if (b.ekPaketler === undefined) return;
  if (!metinDizisiMi(b.ekPaketler)) throw new Error('bölüm ekPaketler dizisi boş olmayan metinler taşır: ' + b.no);
  for (const paket of b.ekPaketler) {
    if (gorulen.paket.has(paket)) throw new Error('bölüm kayıt defterinde yinelenen paket: ' + paket);
    gorulen.paket.add(paket);
  }
}

function birlikteOlmazDogrula(b) {
  if (b.birlikteOlmaz === undefined) return;
  if (!Array.isArray(b.birlikteOlmaz) || b.birlikteOlmaz.some((c) => !Array.isArray(c) || c.length !== 2 || !metinDizisiMi(c))) throw new Error('bölüm birlikteOlmaz çiftleri iki paket adı taşır: ' + b.no);
  const paketAdlari = [b.paket, ...(b.ekPaketler || [])].filter(Boolean);
  for (const [a, c] of b.birlikteOlmaz) {
    if (a === c || !paketAdlari.includes(a) || !paketAdlari.includes(c)) throw new Error('bölüm birlikteOlmaz paketleri bölümde tanımlı olmalı: ' + b.no + ' -> ' + a + ',' + c);
  }
}

function bolumListeAlanlariniDogrula(b, gorulen) {
  if (b.sonAdimlar !== undefined && !metinDizisiMi(b.sonAdimlar)) throw new Error('bölüm sonAdimlar dizisi boş olmayan metinler taşır: ' + b.no);
  ekPaketleriDogrula(b, gorulen);
  birlikteOlmazDogrula(b);
}

// Bölüm kayıt defteri tek kaynaktır: numara, dizin, ad, bölüm paketi, ek paketler ve kurulum sonrası adımlar.
function bolumKaydiniDogrula(b, gorulen) {
  if (!b || !/^\d{2}$/.test(String(b.no)) || typeof b.dizin !== 'string' || !b.dizin || typeof b.ad !== 'string' || !b.ad) throw new Error('bölüm kaydı no (iki hane), dizin ve ad taşır');
  if (!b.dizin.startsWith(b.no + '-')) throw new Error('bölüm dizini numarayla başlamalı: ' + b.no + ' -> ' + b.dizin);
  if (b.paket !== undefined && typeof b.paket !== 'string') throw new Error('bölüm paketi metin olmalı: ' + b.no);
  bolumListeAlanlariniDogrula(b, gorulen);
  bolumGlobalAlanlariniDogrula(b);
  for (const [alan, deger] of [['no', b.no], ['dizin', b.dizin], ['paket', b.paket]]) {
    if (!deger) continue;
    if (gorulen[alan].has(deger)) throw new Error('bölüm kayıt defterinde yinelenen ' + alan + ': ' + deger);
    gorulen[alan].add(deger);
  }
}

export function bolumleriOku(yol = BOLUMLER_YOLU) {
  let veri;
  try {
    veri = JSON.parse(fs.readFileSync(yol, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new Error('bölüm kayıt defteri okunamadı: ' + yol + ' (' + (e instanceof Error ? e.message : String(e)) + ')');
  }
  if (!veri || veri.surum !== 1 || !Array.isArray(veri.bolumler) || !veri.bolumler.length) throw new Error('bölüm kayıt defteri geçersiz: sürüm 1 ve bolumler dizisi gerekli');
  const gorulen = { no: new Set(), dizin: new Set(), paket: new Set() };
  for (const b of veri.bolumler) bolumKaydiniDogrula(b, gorulen);
  return veri;
}

export function bolumleriCoz(bolumler, metin) {
  const numaralar = String(metin || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!numaralar.length) throw new Error('--bolum gerekli: ' + bolumler.map((b) => b.no).join(', ') + ' (virgülle birden çok)');
  const sonuc = [];
  for (const no of numaralar) {
    const b = bolumler.find((x) => x.no === no);
    if (!b) throw new Error('bölüm tanımsız: ' + no + '; geçerli: ' + bolumler.map((x) => x.no).join(', '));
    if (!sonuc.includes(b)) sonuc.push(b);
  }
  return sonuc;
}

export function secimAyristir(metin) {
  const ham = String(metin || '').trim();
  if (!ham) return { tip: 'hepsi', adlar: [] };
  if (/^hepsi$/i.test(ham)) return { tip: 'hepsi', adlar: [] };
  if (/^hic$/i.test(ham)) return { tip: 'hic', adlar: [] };
  const adlar = ham.split(',').map((s) => s.trim()).filter(Boolean);
  if (!adlar.length) throw new Error('--secim geçersiz: ' + SECIM_YARDIM);
  return { tip: 'adlar', adlar };
}

// Seçilen bölümlerin satırları: katalog kayıtları (`kayitlar`) ya da dışlananlar (`dislananlar`), kayıt sırasında.
function bolumSatirlari(katalog, alan, bolumler) {
  const numaralar = new Set(bolumler.map((b) => b.no));
  return katalog[alan].filter((k) => numaralar.has(k.bolum));
}

function hedefProjeCoz(proje) {
  const hedef = path.resolve(proje || depoKoku());
  if (!fs.existsSync(hedef) || !fs.statSync(hedef).isDirectory()) throw new Error('proje dizini yok: ' + hedef);
  return hedef;
}

// kaplama: paketin adını taşıdığı tüm beceriler (yeni kurulacak + yüklü/sahipli olduğu için atlanan); ad seçimi bu kümeden çözülür.
function paketKurulacak({ paket, beceriler, proje, paketKoku, guncelle }) {
  const sonuc = paketYukle({ paket, paketKoku, hedefKok: path.join(proje, '.agents'), kuruCalisma: true, zorla: guncelle, secim: beceriler });
  return { paket, kurulacak: sonuc.tasinan, atlanan: sonuc.atlanan, uyarilar: sonuc.uyarilar || [], kaplama: [...new Set([...sonuc.tasinan, ...sonuc.atlanan.map((a) => a.beceri)])] };
}

// Tek adı seçime çözer (katalog kaydı, paket bütünü ya da paket becerisi); bulunamayan ad için false döner.
function secimAdiniCoz(ad, { katalog, kayitlar, paketler, kaplamaAl, secilenKayitlar, secilenPaketler }) {
  const kayit = kayitBul(katalog, ad);
  if (kayit) {
    if (!kayitlar.includes(kayit)) throw new Error('kayıt seçilen bölümde değil: ' + kayit.ad + ' (bölüm ' + kayit.bolum + '; --bolum ' + kayit.bolum + ' verin)');
    if (!secilenKayitlar.includes(kayit)) secilenKayitlar.push(kayit);
    return true;
  }
  const tumu = paketler.find((p) => p === ad.toLowerCase());
  if (tumu) { secilenPaketler.set(tumu, { paket: tumu, beceriler: null }); return true; }
  const sahip = paketler.find((p) => kaplamaAl(p).includes(ad));
  if (!sahip) return false;
  const mevcut = secilenPaketler.get(sahip);
  if (mevcut && mevcut.beceriler === null) return true;
  if (!mevcut) secilenPaketler.set(sahip, { paket: sahip, beceriler: [] });
  const liste = secilenPaketler.get(sahip).beceriler;
  if (!liste.includes(ad)) liste.push(ad);
  return true;
}

// Bölümlerin birlikteOlmaz kuralları: iki paket aynı seçimde varsa kurulumu durdurur.
function birlikteOlmazDenetle(bolumler, paketAdlari) {
  for (const b of bolumler) {
    for (const [a, c] of b.birlikteOlmaz || []) {
      if (paketAdlari.includes(a) && paketAdlari.includes(c)) throw new Error('bölüm ' + b.no + ': ' + a + ' ile ' + c + ' birlikte seçilemez; cihaz katmanından birini seçin');
    }
  }
}

// Seçimi katalog kayıtlarına ve paket becerilerine çözer; paket beceri adları klon gerektirdiğinden yalnız katalogda bulunmayan ad için çözülür.
export function secimiCoz({ katalog, bolumler, secim, proje, paketKoku }) {
  const temelPaketler = bolumler.map((b) => b.paket).filter(Boolean);
  const paketler = bolumler.flatMap((b) => [b.paket, ...(b.ekPaketler || [])].filter(Boolean));
  const kayitlar = bolumSatirlari(katalog, 'kayitlar', bolumler);
  if (secim.tip === 'hic') return { kayitlar: [], paketler: [] };
  if (secim.tip === 'hepsi') {
    birlikteOlmazDenetle(bolumler, temelPaketler);
    return { kayitlar, paketler: temelPaketler.map((paket) => ({ paket, beceriler: null })) };
  }
  const kaplamalar = new Map();
  // Her paketin beceri adları ilk ihtiyaçta ve bir kez çözülür: yalnız katalog adı içeren seçim klon (ağ) istemez.
  const kaplamaAl = (paket) => {
    if (!kaplamalar.has(paket)) kaplamalar.set(paket, paketKurulacak({ paket, beceriler: null, proje, paketKoku, guncelle: false }).kaplama);
    return kaplamalar.get(paket);
  };
  const secilenKayitlar = [];
  const secilenPaketler = new Map();
  const baglam = { katalog, kayitlar, paketler, kaplamaAl, secilenKayitlar, secilenPaketler };
  const bulunamayan = secim.adlar.filter((ad) => !secimAdiniCoz(ad, baglam));
  if (bulunamayan.length) throw new Error('seçim bulunamadı: ' + bulunamayan.join(', ') + '; ' + SECIM_YARDIM);
  birlikteOlmazDenetle(bolumler, [...secilenPaketler.keys()]);
  return { kayitlar: secilenKayitlar, paketler: [...secilenPaketler.values()] };
}

function katalogOzeti(kayit) {
  return { repo: kayit.repo || '', kapsam: kayit.kapsam || 'proje', sinir: kayit.sinir || '' };
}

function bolumOzeti(bolumler) {
  return bolumler.map(({ no, ad, dizin }) => ({ no, ad, dizin }));
}

// Lisans onayı isteyen paketler: manifestteki `lisans` alanı kurulumda açık onay kapısıdır.
function paketLisanslari(paketKoku, paketler) {
  const sonuc = [];
  for (const p of paketler) {
    const ad = typeof p === 'string' ? p : p.paket;
    const lisans = manifestPaketOku(paketKoku, ad)?.lisans;
    if (typeof lisans === 'string' && lisans.trim()) sonuc.push({ paket: ad, lisans: lisans.trim() });
  }
  return sonuc;
}

// Bölümün global opsiyonel becerileri ~/.agents/skills altında var mı denetler; eksik varsa uyarı üretir (kurulumu durdurmaz).
export function globalBeceriKontrolEt(bolumler, ev = os.homedir()) {
  const sonuc = [];
  for (const b of bolumler || []) {
    if (!Array.isArray(b.globalBeceriler) || !b.globalBeceriler.length) continue;
    const eksik = b.globalBeceriler.filter((ad) => !fs.existsSync(path.join(ev, '.agents', 'skills', ad, 'SKILL.md')));
    const opsiyonel = b.globalOpsiyonel || b.dizin;
    const uyari = eksik.length
      ? 'Global ' + opsiyonel + ' eksik (' + eksik.join(', ') + '); proje kurulumu sürer, tam beceri desteği için README.md opsiyonel ekleme istemiyle `agents-tr sync --opsiyoneller-ekle ' + opsiyonel + '` çalıştırın.'
      : '';
    sonuc.push({ bolum: b.no, opsiyonel, eksik, uyari });
  }
  return sonuc;
}

// Yazmadan plan: seçilen kayıtların adımları, paketin kuracağı beceriler, dışlananların gerekçeleri ve bölümün son adımları.
export function projePlanla({ bolumler, katalog, secim, proje, platform, paketKoku, guncelle = false, ev = os.homedir() }) {
  const cozum = secimiCoz({ katalog, bolumler, secim, proje, paketKoku });
  const yuklu = new Set(durum({ proje, platform }).map((k) => k.ad));
  return {
    proje,
    platform,
    bolumler: bolumOzeti(bolumler),
    secim: { tip: secim.tip, adlar: secim.adlar },
    katalog: cozum.kayitlar.map((kayit) => ({ ...katalogOzeti(kayit), ...planCikar(kayit, { proje, platform }), mevcut: yuklu.has(kayit.ad) })),
    paket: cozum.paketler.map((p) => paketKurulacak({ ...p, proje, paketKoku, guncelle })),
    lisanslar: paketLisanslari(paketKoku, cozum.paketler),
    globalKontrol: globalBeceriKontrolEt(bolumler, ev),
    dislananlar: bolumSatirlari(katalog, 'dislananlar', bolumler),
    sonAdimlar: bolumler.flatMap((b) => b.sonAdimlar || [])
  };
}

function kurSonumu(kayit, r) {
  return { ad: r.ad, durum: r.durum, beceriler: r.beceriler || r.onceki?.beceriler || [], mcp: r.mcp || [], atlananlar: r.atlananlar || [], dogrulama: r.dogrulama || [] };
}

// Uygulama: önce katalog kayıtları, sonra paket. İlk hata durdurur; yarım kayıt manifestte durumla işaretlidir ve kısa raporla döner.
export async function projeKur({ bolumler, katalog, secim, proje, platform, paketKoku, guncelle = false, ev = os.homedir(), lisansOnayi = false }) {
  const cozum = secimiCoz({ katalog, bolumler, secim, proje, paketKoku });
  const lisanslar = paketLisanslari(paketKoku, cozum.paketler);
  if (lisanslar.length && lisansOnayi !== true) throw new Error('lisans onayı gerekli: ' + lisanslar.map((l) => l.paket + ' (' + l.lisans + ')').join('; ') + ' — kullanıcıya lisansı bildirip açık onay aldıktan sonra --lisans-onayi ekleyin');
  const sonuc = { proje, platform, bolumler: bolumOzeti(bolumler), secim: { tip: secim.tip, adlar: secim.adlar }, katalog: [], paket: [], lisanslar, globalKontrol: globalBeceriKontrolEt(bolumler, ev), durum: [], hata: '', kod: 0 };
  try {
    for (const kayit of cozum.kayitlar) sonuc.katalog.push(kurSonumu(kayit, await kur({ kayit, proje, platform, guncelle })));
    for (const p of cozum.paketler) {
      const r = paketYukle({ paket: p.paket, paketKoku, hedefKok: path.join(proje, '.agents'), zorla: guncelle, secim: p.beceriler });
      sonuc.paket.push({ paket: r.paket, kuruldu: r.tasinan, atlanan: r.atlanan, uyarilar: r.uyarilar || [] });
    }
  } catch (e) {
    sonuc.hata = e instanceof Error ? e.message : String(e);
    sonuc.kod = 1;
  }
  sonuc.durum = durum({ proje, platform, katalog });
  return sonuc;
}

// Paket manifestindeki kaynak repo adresleri: `liste` satır eşlemesi ve durdurma kuralı bu adreslerle doğrulanır.
function paketKaynaklariOku(paketKoku, paket) {
  return (manifestPaketOku(paketKoku, paket)?.kaynaklar || []).map((k) => k.repo).filter(Boolean);
}

export function projeListele({ bolumler, katalog, paketKoku, proje }) {
  const manifest = proje ? manifestOku(path.join(proje, '.agents')) : { paketler: {} };
  return bolumler.map((b) => {
    const paketKaynaklari = b.paket ? paketKaynaklariOku(paketKoku, b.paket) : [];
    return {
      no: b.no,
      ad: b.ad,
      dizin: b.dizin,
      paket: b.paket || '',
      paketKaynakSayisi: paketKaynaklari.length,
      paketKaynaklari,
      ekPaketler: (b.ekPaketler || []).map((paket) => {
        const kaynaklar = paketKaynaklariOku(paketKoku, paket);
        return { paket, kaynakSayisi: kaynaklar.length, kaynaklar };
      }),
      katalog: bolumSatirlari(katalog, 'kayitlar', [b]).map((k) => ({ ad: k.ad, takmaAdlar: k.takmaAdlar || [], adimlar: k.adimlar.map((a) => a.tip).join('+'), kapsam: k.kapsam || 'proje', repo: k.repo || '', yuklu: Object.hasOwn(manifest.paketler, k.ad) })),
      dislananlar: bolumSatirlari(katalog, 'dislananlar', [b]).map((d) => ({ ad: d.ad, repo: d.repo || '', neden: d.neden })),
      sonAdimlar: b.sonAdimlar || []
    };
  });
}

// Kaldırma kayıt türüne göre ayrışır: katalog kaydı proje-kur, paket skills-yukle ile silinir; yalnız kaydın sahip olduğu dosyalar.
export function projeKaldir({ adlar, proje, platform, kuruCalisma = false }) {
  if (!adlar.length) throw new Error('kaldir için en az bir ad gerekli');
  const hedefKok = path.join(proje, '.agents');
  const paketler = manifestOku(hedefKok).paketler;
  // Tüm adlar önce denetlenir: yüklü olmayan varsa hiçbir kayda dokunulmaz (kısmi kaldırma olmaz).
  const eksik = adlar.filter((ad) => !Object.hasOwn(paketler, ad));
  if (eksik.length) throw new Error('bu depoda yüklü değil: ' + eksik.join(', '));
  return adlar.map((ad) => {
    const kayit = paketler[ad];
    if (manifestKayitTuru(kayit) === 'skills-yukle') return { ad, tur: 'paket', ...paketKaldir({ paket: ad, hedefKok, kuruCalisma }) };
    return { ad, tur: 'katalog', ...kaldir({ ad, proje, platform, kuruCalisma }) };
  });
}

// Artık temizliği: projedeki tüm katalog kayıtlarını ve paketleri geri alır; kullanıcı içeriği taşıyan kayıt manifestte kalır ve atlanan olarak raporlanır.
export function projeTemizle({ proje, platform, kuruCalisma = false }) {
  const hedefKok = path.join(proje, '.agents');
  const once = Object.keys(manifestOku(hedefKok).paketler).length;
  const katalog = temizle({ proje, platform, kuruCalisma });
  const paket = paketleriTemizle({ hedefKok, kuruCalisma });
  const kalan = Object.keys(manifestOku(hedefKok).paketler).length;
  return { kaldirilan: once - kalan, kalan, atlanan: [...katalog.atlanan, ...paket.atlanan] };
}

// Bozuk kayıt: doğrulaması geçmedi ya da dosyası eksik; `durum` bunu çıkış koduna taşır.
const kayitBozukMu = (k) => k.durum !== 'ok' || k.eksik.length;

function kayitAltKomutu(alt, { proje, platform, kuruCalisma, adlar, tumBolumler, katalog, ev }) {
  if (alt === 'durum') {
    const kayitlar = durum({ proje, platform, katalog });
    const yukluAdlar = new Set(kayitlar.map((k) => k.ad));
    const aktifNo = new Set(katalog.kayitlar.filter((k) => yukluAdlar.has(k.ad)).map((k) => k.bolum));
    const globalKontrol = globalBeceriKontrolEt(tumBolumler.filter((b) => aktifNo.has(b.no)), ev);
    return { komut: 'durum', proje, durum: kayitlar, globalKontrol, kod: kayitlar.some(kayitBozukMu) ? 1 : 0 };
  }
  if (alt === 'kaldir') {
    const kaldirilan = projeKaldir({ adlar, proje, platform, kuruCalisma });
    return { komut: 'kaldir', proje, kaldirilan, kod: kaldirilan.some((k) => k.durum === 'kaldir-hatasi') ? 1 : 0 };
  }
  const temizlik = projeTemizle({ proje, platform, kuruCalisma });
  return { komut: 'temizle', proje, kuruCalisma, temizlik, kod: temizlik.kalan > 0 ? 1 : 0 };
}

// `liste` proje istemez: bölüm kayıt defteri, katalog ve paketler salt okunur listelenir; proje verilmişse yüklülük de gösterilir.
function listeSonucu(secenek, { tumBolumler, katalog, paketKoku }) {
  const bolumler = secenek.bolum ? bolumleriCoz(tumBolumler, secenek.bolum) : tumBolumler;
  const proje = secenek.proje ? hedefProjeCoz(secenek.proje) : '';
  return { komut: 'liste', proje, bolumler: projeListele({ bolumler, katalog, paketKoku, proje }), kod: 0 };
}

export async function projeCalistir(secenek = {}) {
  const tumBolumler = bolumleriOku(secenek.bolumlerYolu).bolumler;
  const katalog = katalogOku(secenek.katalogYolu);
  const paketKoku = secenek.paketKoku || PAKETLER_KOKU;
  const alt = String(secenek.altKomut || '');
  if (alt === 'liste') return listeSonucu(secenek, { tumBolumler, katalog, paketKoku });
  if (!KAYIT_ALT_KOMUTLARI.includes(alt)) throw new Error((alt ? 'bilinmeyen alt komut: ' + alt + '\n' : '') + KULLANIM);
  const proje = hedefProjeCoz(secenek.proje);
  const platform = secenek.platform || '';
  const ev = secenek.ev ? path.resolve(secenek.ev) : os.homedir();
  const kuruCalisma = secenek.kuruCalisma === true;
  if (alt !== 'plan' && alt !== 'kur') return kayitAltKomutu(alt, { proje, platform, kuruCalisma, adlar: secenek.adlar || [], tumBolumler, katalog, ev });
  if (!secenek.bolum) throw new Error('--bolum gerekli: ' + tumBolumler.map((b) => b.no).join(', ') + ' (virgülle birden çok)');
  if (alt === 'kur' && !secenek.secim) throw new Error('kur için --secim verin: ' + SECIM_YARDIM);
  const ortak = { bolumler: bolumleriCoz(tumBolumler, secenek.bolum), katalog, secim: secimAyristir(secenek.secim), proje, platform, paketKoku, guncelle: secenek.guncelle === true, lisansOnayi: secenek.lisansOnayi === true, ev };
  if (alt === 'plan') return { komut: 'plan', ...projePlanla(ortak), kod: 0 };
  return { komut: 'kur', ...await projeKur(ortak) };
}

function paketEtiketi(ad, kaynakSayisi, kaynaklar) {
  return ad + ' (' + kaynakSayisi + ' kaynak' + (kaynaklar?.length ? ': ' + kaynaklar.join(', ') : '') + ')';
}

function listeSatirlari(sonuc) {
  const satirlar = [];
  for (const b of sonuc.bolumler) {
    satirlar.push('Bölüm ' + b.no + ' — ' + b.ad + ' — dizin: ' + b.dizin + ' — paket: ' + (b.paket ? paketEtiketi(b.paket, b.paketKaynakSayisi, b.paketKaynaklari) : '(yok)'));
    if (b.ekPaketler?.length) satirlar.push('  Ek paketler: ' + b.ekPaketler.map((p) => paketEtiketi(p.paket, p.kaynakSayisi, p.kaynaklar)).join(', '));
    satirlar.push('  Katalog (' + b.katalog.length + '): ' + (b.katalog.map((k) => k.ad + ' [' + k.adimlar + '; ' + (k.yuklu ? 'yüklü' : 'yüklü değil') + ']' + (k.repo ? ' (' + k.repo + ')' : '')).join(', ') || '(yok)'));
    satirlar.push('  Dışlanan (' + b.dislananlar.length + '): ' + (b.dislananlar.map((d) => d.ad + ' — ' + d.neden + (d.repo ? ' (' + d.repo + ')' : '')).join('; ') || '(yok)'));
    if (b.sonAdimlar.length) satirlar.push('  Son adımlar: ' + b.sonAdimlar.map((s, i) => i + 1 + ') ' + s).join(' '));
  }
  return satirlar.join('\n');
}

function globalUyariSatirlari(sonuc) {
  return (sonuc.globalKontrol || []).filter((k) => k.uyari).map((k) => 'Uyarı: ' + k.uyari);
}

function planSatirlari(sonuc) {
  const satirlar = ['Katalog (' + sonuc.katalog.length + '):'];
  for (const k of sonuc.katalog) {
    const hedefler = [...new Set(k.adimlar.map((a) => a.hedef).filter(Boolean))];
    satirlar.push('  ' + k.ad + ' — ' + k.adimlar.map((a) => a.tip).join('+') + ' — ' + (k.mevcut ? 'yüklü (kurulumda atlanır; --guncelle ile yenilenir)' : 'yeni') + ' — hedef: ' + ETIKET(hedefler));
  }
  for (const p of sonuc.paket) {
    satirlar.push('Paket ' + p.paket + ': kurulacak ' + ETIKET(p.kurulacak) + '; atlanan ' + (p.atlanan.map((a) => a.beceri + ':' + a.neden).join(', ') || '(yok)'));
    for (const u of p.uyarilar) satirlar.push('  Uyarı: ' + u);
  }
  for (const l of sonuc.lisanslar || []) satirlar.push('Lisans onayı gerekli: ' + l.paket + ' — ' + l.lisans);
  satirlar.push(...globalUyariSatirlari(sonuc));
  satirlar.push('Dışlanan (kurulmaz): ' + ETIKET(sonuc.dislananlar.map((d) => d.ad)));
  sonuc.sonAdimlar.forEach((s, i) => satirlar.push('Son adım ' + (i + 1) + ') ' + s));
  return satirlar;
}

const durumSayaci = (kayitlar) => kayitlar.reduce((sayac, k) => ({ ...sayac, [k.durum]: (sayac[k.durum] || 0) + 1 }), {});

function kurSatirlari(sonuc) {
  const sayac = durumSayaci(sonuc.katalog);
  const satirlar = ['Katalog: ' + (sayac.kuruldu || 0) + ' kuruldu, ' + (sayac['zaten-yuklu'] || 0) + ' zaten yüklü — ' + ETIKET(sonuc.katalog.map((k) => k.ad + ': ' + k.durum))];
  for (const p of sonuc.paket) {
    satirlar.push('Paket ' + p.paket + ': ' + p.kuruldu.length + ' beceri kuruldu (' + ETIKET(p.kuruldu) + '), ' + p.atlanan.length + ' atlandı (' + ETIKET(p.atlanan.map((a) => a.beceri + ':' + a.neden)) + ')');
    for (const u of p.uyarilar) satirlar.push('  Uyarı: ' + u);
  }
  satirlar.push(...globalUyariSatirlari(sonuc));
  const bozuk = sonuc.durum.filter(kayitBozukMu);
  satirlar.push('Durum: ' + sonuc.durum.length + ' kayıt, ' + bozuk.length + ' eksik/bozuk' + (bozuk.length ? ' — ' + ETIKET(bozuk.map((k) => k.ad + ' [' + k.durum + '] ' + ETIKET(k.eksik))) : ''));
  return satirlar;
}

function durumSatiri(k) {
  const eksik = k.eksik.length ? ' — eksik: ' + ETIKET(k.eksik) : '';
  const degisen = k.degisen.length ? ' — değişen: ' + ETIKET(k.degisen) : '';
  // Kayıt yarım kalmış ama dosyalar tamsa durum ok'dur; kayıt yalnız kur --guncelle ile tazelenir.
  const kayit = k.kayit && k.kayit !== k.durum ? ' (kayıt: ' + k.kayit + '; kur --guncelle tazeler)' : '';
  return '  ' + k.ad + ' — ' + k.durum + (eksik || degisen ? eksik + degisen : ' — tam') + kayit;
}

function kaldirSatiri(k) {
  const atlanan = (k.atlanan || []).map((a) => (a.beceri || '') + ':' + a.neden);
  return '  ' + k.ad + ' (' + k.tur + ') — silinen: ' + ETIKET(k.silinen) + '; atlanan: ' + ETIKET(atlanan) + (k.geriAlinamaz && k.geriAlinamaz.length ? '; geri alınamaz: ' + ETIKET(k.geriAlinamaz) : '');
}

export function projeRaporMetni(sonuc) {
  if (sonuc.komut === 'liste') return listeSatirlari(sonuc);
  if (sonuc.komut === 'durum') {
    return ['agents-tr proje durum — ' + sonuc.proje, ...sonuc.durum.map(durumSatiri), ...globalUyariSatirlari(sonuc)].join('\n');
  }
  if (sonuc.komut === 'kaldir') {
    return ['agents-tr proje kaldir — ' + sonuc.proje, ...sonuc.kaldirilan.map(kaldirSatiri)].join('\n');
  }
  if (sonuc.komut === 'temizle') {
    const t = sonuc.temizlik;
    return ['agents-tr proje temizle — ' + sonuc.proje + (sonuc.kuruCalisma ? ' (kuru çalışma)' : ''), '  kaldırılan kayıt: ' + t.kaldirilan + ', kalan: ' + t.kalan + '; atlanan: ' + ETIKET(t.atlanan.map((a) => (a.ad || a.beceri || '') + ':' + a.neden))].join('\n');
  }
  const bolumler = ETIKET((sonuc.bolumler || []).map((b) => b.no + ' (' + b.ad + ')'));
  const secim = sonuc.secim.tip === 'adlar' ? ETIKET(sonuc.secim.adlar) : sonuc.secim.tip;
  const satirlar = ['agents-tr proje ' + sonuc.komut + ' — bölüm ' + bolumler + ' — seçim: ' + secim + ' — proje: ' + sonuc.proje + ' — platform: ' + sonuc.platform];
  satirlar.push(...(sonuc.komut === 'plan' ? planSatirlari(sonuc) : kurSatirlari(sonuc)));
  if (sonuc.hata) satirlar.push('HATA (kurulum durdu): ' + sonuc.hata);
  return satirlar.join('\n');
}
