// ajan-yaz: tek tarife kaynağından (mcp-tarifleri) üç ajanın yapılandırmasını plan|uygula|kayit ile idempotent yazar.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import {
  KALDIRILAN_SUNUCULAR,
  KURUCU_SUNUCULARI,
  OPSIYONEL_SUNUCULAR,
  PLATFORM_ADLARI,
  PLATFORM_YOLLARI,
  SUNUCULAR,
  antigravityGirdisi,
  antigravityKancalari,
  kuralBlokMetni,
  opencodeGirdisi,
  sunucuTarifiCoz,
  varsayilanKok,
  zcodeGirdisi,
  zcodeKancalari
} from './mcp-tarifleri.mjs';
import { ANTIGRAVITY_KURAL_SINIRI_BAYT, anayasayaBenziyor, antigravityKuralBirlestir, antigravityKuralBol, kuralDosyasiAyrist, kuralDosyasiKur } from './kural-sozlesme.mjs';

const YEDEK_SINIRI = 2;
const KURAL_BLOK_ADI = 'agents-tr:tools';
const FASTSH_BLOK_BASI = '<!-- fastsh:start -->';
const FASTSH_ENFORCE_ADI = 'fastsh-enforce';
const ANTIGRAVITY_KANCA_ADI = 'agents-tr-kapanis';
const KANCA_TALIMAT_TURU = 'talimat';
const KANCA_DUZEN_TURU = 'duzen-kapisi';
const KANCA_KAPANIS_TURU = 'kapanis';
const SERENA_KANCA_EYLEMLERI = Object.freeze({ activate: 'serena-activate', remind: 'serena-remind', reset: 'serena-reset', cleanup: 'serena-cleanup' });
export const ZCODE_KAPALI_EKLENTILER = Object.freeze(['browser-use@zcode-plugins-official']);
const GIRDICI = Object.freeze({ zcode: zcodeGirdisi, antigravity: antigravityGirdisi, opencode: opencodeGirdisi });
const MANIFEST_ALANLARI = Object.freeze(['surum', 'olusturma', 'guncelleme', 'platformlar', 'sunucular', 'dosyalar', 'kancalar', 'araclar', 'pathEkleri', 'kisayolar', 'yedekler', 'temizlenenler']);
const KIPLER = Object.freeze(['plan', 'uygula', 'kayit']);
const KULLANIM = 'Kullanım: node araclar/ajan-yaz.mjs <plan|uygula|kayit> [--platform zcode,antigravity,opencode] [--kok <dizin>] [--ev <dizin>] [--depo <dizin>] [--surum <damga>] [--opsiyoneller hepsi|hic|ad,ad] [--arac ad:yöntem[:sürüm]]… [--path-eki <dizin>]… [--kisayol <yol>]… [--beceri-kaynagi <dizin> --kaynak-surum <damga>] [--plan] [--json] [--maskesiz]';

function opsiyonellerCoz(deger) {
  if (deger === undefined) return null;
  const ham = String(deger).trim().toLowerCase();
  if (!ham || ham === 'hic' || ham === 'hiç' || ham === 'hicbirini' || ham === 'yok') return [];
  if (ham === 'hepsi' || ham === 'tumu' || ham === 'tümü') return [...OPSIYONEL_SUNUCULAR];
  const liste = [...new Set(ham.split(',').map((ad) => ad.trim()).filter(Boolean))];
  for (const ad of liste) if (!OPSIYONEL_SUNUCULAR.includes(ad)) throw new Error('Bilinmeyen opsiyonel MCP: ' + ad + ' (beklenen: ' + OPSIYONEL_SUNUCULAR.join(', ') + ' ya da hepsi|hic)');
  return liste;
}

function nesneMi(deger, konu, yol) {
  if (deger === undefined || deger === null) return {};
  if (typeof deger !== 'object' || Array.isArray(deger)) throw new Error('Geçersiz yapılandırma: "' + konu + '" bir nesne olmalı — ' + yol);
  return deger;
}

function mcpSunuculariniAl(yapilandirma, platform, yol) {
  if (platform === 'antigravity') return nesneMi(yapilandirma.mcpServers, 'mcpServers', yol);
  const mcp = nesneMi(yapilandirma.mcp, 'mcp', yol);
  return nesneMi(mcp.servers, 'mcp.servers', yol);
}

// Yönetilen ZCode kanca grubunu türle tanır: talimat grubu --talimat, düzen kapısı --duzen-kapisi, Serena grupları --client, kapanış grubu kapanis-denetle.mjs ile tanınır.
function kancaGrupTuru(grup) {
  const ilk = Array.isArray(grup && grup.hooks) ? grup.hooks[0] : null;
  const args = ilk && Array.isArray(ilk.args) ? ilk.args : [];
  if (args[1] === '--talimat') return KANCA_TALIMAT_TURU;
  if (args[1] === '--duzen-kapisi') return KANCA_DUZEN_TURU;
  if (args.some((a) => typeof a === 'string' && a.replace(/\\/g, '/').endsWith('/kapanis-denetle.mjs'))) return KANCA_KAPANIS_TURU;
  if (args[1] === '--client' && Object.hasOwn(SERENA_KANCA_EYLEMLERI, args[0])) return SERENA_KANCA_EYLEMLERI[args[0]];
  return '';
}

// context-mode kendi hook gruplarını kanonik matcher ve sonda taşır; yönetilen gruplar onların önüne eklenir.
function contextModeGrubuMu(grup) {
  const hooks = Array.isArray(grup && grup.hooks) ? grup.hooks : [];
  return hooks.some((kanca) => [kanca && kanca.args && kanca.args[0], kanca && kanca.command].some((deger) => typeof deger === 'string' && deger.includes('context-mode')));
}

// Kullanıcı eklediği ortam anahtarlarını (ör. CONTEXT7_API_KEY) tarife güncellemesinde korur; hedef anahtarlar kazanır.
export function mcpGirdisiKoru(mevcut, hedef) {
  if (!mevcut || typeof mevcut !== 'object' || Array.isArray(mevcut)) return hedef;
  const sonuc = { ...hedef };
  for (const alan of ['env', 'environment']) {
    const eski = mevcut[alan];
    const yeni = hedef && hedef[alan];
    if (eski && typeof eski === 'object' && !Array.isArray(eski) && yeni && typeof yeni === 'object' && !Array.isArray(yeni)) {
      sonuc[alan] = { ...eski, ...yeni };
    }
  }
  return sonuc;
}

export function mcpBirlestir(mevcut, hedefler, kaldirilacaklar = []) {
  const kaynak = nesneMi(mevcut, 'mcp sunucuları', '(birleştirme)');
  const sunucular = {};
  const eklenen = [];
  const guncellenen = [];
  const ayni = [];
  const kaldirilan = [];
  for (const ad of Object.keys(kaynak)) {
    if (kaldirilacaklar.includes(ad)) {
      kaldirilan.push(ad);
      continue;
    }
    if (!Object.hasOwn(hedefler, ad)) sunucular[ad] = kaynak[ad];
  }
  for (const ad of Object.keys(hedefler)) {
    if (!Object.hasOwn(kaynak, ad)) {
      sunucular[ad] = hedefler[ad];
      eklenen.push(ad);
      continue;
    }
    if (isDeepStrictEqual(kaynak[ad], hedefler[ad])) {
      sunucular[ad] = kaynak[ad];
      ayni.push(ad);
    } else {
      sunucular[ad] = hedefler[ad];
      guncellenen.push(ad);
    }
  }
  return { sunucular, eklenen, guncellenen, ayni, kaldirilan };
}

// Yönetilen grupları kendi türlerinin yerinde değiştirir, yenilerini sona ekler; yukarı akış gruplarına dokunmaz.
export function zcodeKancalariBirlestir(events, yonetilen) {
  const mevcut = nesneMi(events, 'hooks.events', '(birleştirme)');
  const hedefler = nesneMi(yonetilen, 'yönetilen kancalar', '(birleştirme)');
  const sonuc = {};
  const eklenen = [];
  const guncellenen = [];
  const kaldirilan = [];
  for (const olay of Object.keys(mevcut)) {
    sonuc[olay] = Array.isArray(mevcut[olay]) ? [...mevcut[olay]] : [];
  }
  for (const olay of Object.keys(hedefler)) {
    const liste = Array.isArray(sonuc[olay]) ? sonuc[olay] : (sonuc[olay] = []);
    const turSira = new Map();
    liste.forEach((grup, sira) => {
      const tur = kancaGrupTuru(grup);
      if (tur && !turSira.has(tur)) turSira.set(tur, sira);
    });
    for (const hedefGrup of hedefler[olay]) {
      const tur = kancaGrupTuru(hedefGrup);
      const sira = turSira.get(tur);
      if (sira === undefined) {
        const cmSira = liste.findIndex((grup) => contextModeGrubuMu(grup));
        if (cmSira === -1) liste.push(hedefGrup); else liste.splice(cmSira, 0, hedefGrup);
        eklenen.push(olay + ':' + tur);
        continue;
      }
      const eski = liste[sira];
      if (isDeepStrictEqual(eski, hedefGrup)) continue;
      liste[sira] = hedefGrup;
      guncellenen.push(olay + ':' + tur);
      const eskiKomut = eski && Array.isArray(eski.hooks) && eski.hooks[0] ? eski.hooks[0].command : '';
      if (typeof eskiKomut === 'string' && eskiKomut && !path.isAbsolute(eskiKomut)) kaldirilan.push(olay + ':' + tur);
    }
  }
  return { events: sonuc, eklenen, guncellenen, kaldirilan };
}

export function antigravityKancalariBirlestir(mevcut, yonetilen) {
  const kaynak = nesneMi(mevcut, 'kancalar', '(birleştirme)');
  const hedefler = nesneMi(yonetilen, 'yönetilen kancalar', '(birleştirme)');
  const kancalar = { ...kaynak };
  const eklenen = [];
  const guncellenen = [];
  for (const ad of Object.keys(hedefler)) {
    if (!Object.hasOwn(kaynak, ad)) {
      kancalar[ad] = hedefler[ad];
      eklenen.push(ad);
      continue;
    }
    if (!isDeepStrictEqual(kaynak[ad], hedefler[ad])) {
      kancalar[ad] = hedefler[ad];
      guncellenen.push(ad);
    }
  }
  return { kancalar, eklenen, guncellenen };
}

// Kural dosyasının üç durumunu hesaplar: ayni | yazilacak | atlandi; fastsh bloğu yerinde ve bayt eşit korunur; önekin sondaki satır sonuna da dokunulmaz.
export function kuralDosyasiHesapla(mevcutMetin, { onek, bloklar, kullaniciOnayi = false }) {
  const onekMetni = String(onek ?? '').replace(/\r\n?/g, '\n');
  const hedefOnek = onekMetni.trim();
  const sonSatirSonu = onekMetni.endsWith('\n') ? '\n' : '';
  const yonetilen = Array.isArray(bloklar) ? bloklar : [];
  const hedefMetinler = yonetilen.map((blok) => blok.metin);
  const bos = typeof mevcutMetin !== 'string' || !mevcutMetin.trim();
  if (bos) return { metin: kuralDosyasiKur(hedefOnek + sonSatirSonu, hedefMetinler), durum: 'yazilacak', notlar: [] };
  const cozum = kuralDosyasiAyrist(mevcutMetin);
  const notlar = [];
  const onekUygun = !cozum.onek || cozum.onek === hedefOnek || anayasayaBenziyor(cozum.onek);
  const kullaniciParcalari = [];
  if (cozum.onek && !onekUygun) kullaniciParcalari.push(cozum.onek);
  kullaniciParcalari.push(...cozum.artan);
  const kullaniciMetni = kullaniciParcalari.join('\n\n');
  if (kullaniciMetni && kullaniciOnayi !== true) {
    return {
      metin: mevcutMetin,
      durum: 'atlandi',
      notlar: ['Kural dosyasında yönetilmeyen kullanıcı içeriği var; onay olmadan yazılmadı (kullaniciOnayi: true ile korunarak yazılır)']
    };
  }
  if (cozum.onek && anayasayaBenziyor(cozum.onek) && cozum.onek !== hedefOnek) notlar.push('anayasa yenilendi');
  if (kullaniciMetni) notlar.push('Kullanıcı içeriği korundu (kullaniciOnayi açık): ' + kullaniciMetni.split('\n')[0]);
  const sira = [...cozum.sira];
  const metinler = sira.map((ad) => {
    const benim = yonetilen.find((blok) => blok.ad === ad);
    return benim ? benim.metin : cozum.bloklar[ad];
  });
  for (const blok of yonetilen) {
    if (!sira.includes(blok.ad)) {
      sira.push(blok.ad);
      metinler.push(blok.metin);
    }
  }
  const parcalar = [];
  if (kullaniciMetni) parcalar.push(kullaniciMetni);
  parcalar.push(...metinler);
  const metin = hedefOnek + sonSatirSonu + '\n' + parcalar.join('\n\n') + '\n';
  return { metin, durum: metin === mevcutMetin ? 'ayni' : 'yazilacak', notlar };
}

export function yapilandirmaOku(yol) {
  if (!fs.existsSync(yol)) return {};
  let ham;
  try {
    ham = fs.readFileSync(yol, 'utf8');
  } catch (hata) {
    throw new Error('Yapılandırma okunamadı: ' + yol + ' (' + hata.message + ')');
  }
  if (!ham.trim()) return {};
  let cozumlu;
  try {
    cozumlu = JSON.parse(ham);
  } catch {
    throw new Error('Geçersiz JSON: ' + yol + ' — dosya elle incelenmeli; yazma yapılmadı');
  }
  if (cozumlu === null || typeof cozumlu !== 'object' || Array.isArray(cozumlu)) {
    throw new Error('Geçersiz JSON: ' + yol + ' — üst düzey değer bir nesne olmalı; yazma yapılmadı');
  }
  return cozumlu;
}

export function atomicYaz(yol, metin) {
  const gecici = yol + '.tmp';
  fs.mkdirSync(path.dirname(yol), { recursive: true });
  try {
    fs.writeFileSync(gecici, metin);
    fs.renameSync(gecici, yol);
  } catch (hata) {
    try {
      fs.rmSync(gecici, { force: true });
    } catch {
      // .tmp silinemezse de asıl hata bildirilir
    }
    throw new Error('Dosya yazılamadı: ' + yol + ' (' + hata.message + ')');
  }
}

function yedekDami(tarih = new Date()) {
  const iki = (sayi) => String(sayi).padStart(2, '0');
  return tarih.getFullYear() + iki(tarih.getMonth() + 1) + iki(tarih.getDate()) + '-' + iki(tarih.getHours()) + iki(tarih.getMinutes()) + iki(tarih.getSeconds());
}

function yedekleriKirp(kok, ad, enCok) {
  const kokYedek = path.join(kok, 'yedek');
  if (!fs.existsSync(kokYedek)) return;
  const damgalar = fs.readdirSync(kokYedek).sort().reverse();
  const saklanan = [];
  for (const damga of damgalar) {
    const dosya = path.join(kokYedek, damga, ad);
    if (!fs.existsSync(dosya)) continue;
    if (saklanan.length < enCok) saklanan.push(dosya);
    else fs.rmSync(dosya, { force: true });
  }
  for (const damga of damgalar) {
    const dizin = path.join(kokYedek, damga);
    if (fs.existsSync(dizin) && fs.readdirSync(dizin).length === 0) fs.rmdirSync(dizin);
  }
}

// Yalnız önceden var olan dosya yedeklenir: <kok>/yedek/<damga>/<platform>__<dosya adı>; hedef başına en yeni 2 saklanır.
function yedekle(kok, damga, yol, platform) {
  const dizin = path.join(kok, 'yedek', damga);
  fs.mkdirSync(dizin, { recursive: true });
  const ad = platform + '__' + path.basename(yol);
  const yedekYolu = path.join(dizin, ad);
  fs.copyFileSync(yol, yedekYolu);
  yedekleriKirp(kok, ad, YEDEK_SINIRI);
  return yedekYolu;
}

// Kanca, args dizisiyle ya da ZCode biçimindeki tek komut dizgisiyle tanınır; ikisinde de context-mode yolu geçer.
function contextModeKancasiVar(events) {
  const gruplar = [];
  for (const liste of Object.values(events || {})) if (Array.isArray(liste)) gruplar.push(...liste);
  return gruplar.some((grup) => Array.isArray(grup && grup.hooks) && grup.hooks.some((kanca) => [kanca.args && kanca.args[0], kanca.command].some((deger) => typeof deger === 'string' && deger.includes('context-mode'))));
}

function kuralOgesiHazirla({ ev, yollar, platform, onek, bloklar, kullaniciOnayi, uyarilar }) {
  const kuralYolu = path.join(ev, ...yollar.kural);
  const ekKuralYolu = yollar.ekKural ? path.join(ev, ...yollar.ekKural) : '';
  const mevcutAna = fs.existsSync(kuralYolu) ? fs.readFileSync(kuralYolu, 'utf8') : '';
  const mevcutEk = ekKuralYolu && fs.existsSync(ekKuralYolu) ? fs.readFileSync(ekKuralYolu, 'utf8') : '';
  const mevcutMetin = ekKuralYolu ? antigravityKuralBirlestir(mevcutAna, mevcutEk) : mevcutAna;
  if (platform !== 'antigravity' && !mevcutMetin.includes(FASTSH_BLOK_BASI)) {
    uyarilar.push(platform + ': fastsh kural bloğu yok — kurucunun (fastsh install --with-rules) mülküdür, ajan-yaz yazmaz');
  }
  const hesap = kuralDosyasiHesapla(mevcutMetin, { onek, bloklar, kullaniciOnayi });
  let durum = hesap.durum;
  if (ekKuralYolu && durum !== 'atlandi') {
    const bol = antigravityKuralBol(hesap.metin);
    durum = mevcutAna === bol.ana && mevcutEk === bol.ek ? 'ayni' : 'yazilacak';
  }
  return { platform, tur: 'kural', yol: kuralYolu, ekYol: ekKuralYolu, mevcutVar: Boolean(mevcutMetin), durum, notlar: hesap.notlar, onek, bloklar, kullaniciOnayi };
}

function kuralOgesiniDogrula(oge) {
  const ana = fs.readFileSync(oge.yol, 'utf8');
  if (!oge.ekYol) {
    const tekrar = kuralDosyasiHesapla(ana, { onek: oge.onek, bloklar: oge.bloklar, kullaniciOnayi: oge.kullaniciOnayi });
    return tekrar.durum === 'ayni' ? '' : 'Kural dosyası yazım sonrası hedefe eşit değil: ' + oge.yol;
  }
  if (Buffer.byteLength(ana, 'utf8') > ANTIGRAVITY_KURAL_SINIRI_BAYT) return 'Antigravity kural dosyası 24000 bayt sınırını aşıyor: ' + oge.yol;
  const ek = fs.existsSync(oge.ekYol) ? fs.readFileSync(oge.ekYol, 'utf8') : '';
  if (ek && Buffer.byteLength(ek, 'utf8') > ANTIGRAVITY_KURAL_SINIRI_BAYT) return 'Antigravity ek kural dosyası 24000 bayt sınırını aşıyor: ' + oge.ekYol;
  const tekrar = kuralDosyasiHesapla(antigravityKuralBirlestir(ana, ek), { onek: oge.onek, bloklar: oge.bloklar, kullaniciOnayi: oge.kullaniciOnayi });
  return tekrar.durum === 'ayni' ? '' : 'Kural dosyası yazım sonrası hedefe eşit değil: ' + oge.yol;
}

function kuralDosyaYaz(yol, tur, platform, icerik, { kok, damga, yedekler, yazilan }) {
  const mevcutVar = fs.existsSync(yol);
  let yedekYolu = '';
  if (mevcutVar) {
    yedekYolu = yedekle(kok, damga, yol, platform);
    yedekler.push({ damga, platform, dosya: path.basename(yol), yedek: yedekYolu });
  }
  atomicYaz(yol, icerik);
  yazilan.push({ platform, tur, durum: mevcutVar ? 'guncelleme' : 'ekleme', yol });
  return yedekYolu;
}

function kuralParcaliUygula(oge, hedefMetin, durum) {
  const mevcutAna = fs.existsSync(oge.yol) ? fs.readFileSync(oge.yol, 'utf8') : '';
  const mevcutEk = fs.existsSync(oge.ekYol) ? fs.readFileSync(oge.ekYol, 'utf8') : '';
  const bol = antigravityKuralBol(hedefMetin);
  const anaDegisti = mevcutAna !== bol.ana;
  const ekDegisti = mevcutEk !== bol.ek && Boolean(bol.ek);
  if (!anaDegisti && !ekDegisti) return;
  let yedekYolu = '';
  if (anaDegisti) yedekYolu = kuralDosyaYaz(oge.yol, oge.tur, oge.platform, bol.ana, durum);
  if (ekDegisti) {
    const ekYedek = kuralDosyaYaz(oge.ekYol, 'ekKural', oge.platform, bol.ek, durum);
    if (!yedekYolu) yedekYolu = ekYedek;
  }
  durum.yazilanOgeler.push(oge);
  const sorun = ogeyiDogrula(oge);
  if (sorun) durum.dogrulama.push({ yol: oge.yol, yedek: yedekYolu, mesaj: sorun });
}

function kuralYoluOku(oge) {
  const mevcutAna = fs.existsSync(oge.yol) ? fs.readFileSync(oge.yol, 'utf8') : '';
  const mevcutEk = oge.ekYol && fs.existsSync(oge.ekYol) ? fs.readFileSync(oge.ekYol, 'utf8') : '';
  return oge.ekYol ? antigravityKuralBirlestir(mevcutAna, mevcutEk) : mevcutAna;
}

function hedefSunuculariCoz({ platform, env, kok, mevcutSunucular, opsiyonelSecim, uyarilar }) {
  const hedefSunucular = {};
  const kaldirilacakOpsiyonel = [];
  for (const ad of SUNUCULAR) {
    if (KURUCU_SUNUCULARI.includes(ad)) continue;
    const opsiyonelMi = OPSIYONEL_SUNUCULAR.includes(ad);
    if (opsiyonelMi && opsiyonelSecim && !opsiyonelSecim.includes(ad)) {
      kaldirilacakOpsiyonel.push(ad);
      continue;
    }
    let tarif;
    try {
      tarif = sunucuTarifiCoz(ad, { env, kok, platform });
    } catch (hata) {
      if (!opsiyonelMi) throw hata;
      uyarilar.push(platform + ': ' + ad + ' MCP girdisi atlandı — ' + (hata instanceof Error ? hata.message : String(hata)));
      kaldirilacakOpsiyonel.push(ad);
      continue;
    }
    hedefSunucular[ad] = mcpGirdisiKoru(mevcutSunucular[ad], GIRDICI[platform](tarif));
  }
  return { hedefSunucular, kaldirilacakOpsiyonel };
}

function zcodeOgesiniZenginlestir(oge, { env, kok, platform, mevcutYap, yapYolu, uyarilar }) {
  const hedefKancalar = zcodeKancalari({ env, kok, platform });
  const hooks = nesneMi(mevcutYap.hooks, 'hooks', yapYolu);
  if (!contextModeKancasiVar(hooks.events)) uyarilar.push(platform + ': context-mode kancaları yok — kurucunun (context-mode setup) mülküdür, ajan-yaz yazmaz');
  const kancaSonuc = zcodeKancalariBirlestir(hooks.events, hedefKancalar);
  oge.hedefKancaGruplari = hedefKancalar;
  oge.kancaDegisikligi = { eklenen: kancaSonuc.eklenen, guncellenen: kancaSonuc.guncellenen, kaldirilan: kancaSonuc.kaldirilan };
  const plugins = nesneMi(mevcutYap.plugins, 'plugins', yapYolu);
  const eklentiler = nesneMi(plugins.enabledPlugins, 'plugins.enabledPlugins', yapYolu);
  const eklentiDegisikligi = { eklenen: [], guncellenen: [], ayni: [] };
  for (const ad of ZCODE_KAPALI_EKLENTILER) {
    if (!Object.hasOwn(eklentiler, ad)) eklentiDegisikligi.eklenen.push(ad);
    else if (eklentiler[ad] !== false) eklentiDegisikligi.guncellenen.push(ad);
    else eklentiDegisikligi.ayni.push(ad);
  }
  oge.eklentiDegisikligi = eklentiDegisikligi;
}

function antigravityKancaOgesi({ env, kok, platform, ev, yollar, uyarilar }) {
  const kancalarYolu = path.join(ev, ...yollar.kancalar);
  const mevcutKancalar = yapilandirmaOku(kancalarYolu);
  if (!mevcutKancalar[FASTSH_ENFORCE_ADI]) uyarilar.push(platform + ': ' + FASTSH_ENFORCE_ADI + ' kancası yok — kurucunun (fastsh install --with-rules) mülküdür, ajan-yaz yazmaz');
  const hedefKancalar = antigravityKancalari({ env, kok, platform });
  const kancaSonuc = antigravityKancalariBirlestir(mevcutKancalar, hedefKancalar);
  return {
    platform,
    tur: 'kancalar',
    yol: kancalarYolu,
    mevcutVar: fs.existsSync(kancalarYolu),
    hedefKancalar,
    kancaDegisikligi: { eklenen: kancaSonuc.eklenen, guncellenen: kancaSonuc.guncellenen }
  };
}

export function planOlustur(baglam, secenek = {}) {
  const ev = baglam.ev;
  const depo = baglam.depo;
  if (!ev) throw new Error('baglam.ev gerekli — hedef ev dizini verilmeli');
  if (!depo) throw new Error('baglam.depo gerekli — depo kökü verilmeli');
  const kok = baglam.kok || varsayilanKok();
  const env = baglam.env || process.env;
  const platformlar = Array.isArray(secenek.platformlar) && secenek.platformlar.length ? secenek.platformlar : [...PLATFORM_ADLARI];
  for (const platform of platformlar) {
    if (!PLATFORM_ADLARI.includes(platform)) throw new Error('Bilinmeyen platform: ' + platform + ' (beklenen: ' + PLATFORM_ADLARI.join(', ') + ')');
  }
  const anayasaYolu = path.join(depo, 'AGENTS-en.md');
  const talimatYolu = path.join(depo, '01-yuklenecekler', 'arac-talimati.md');
  if (!fs.existsSync(anayasaYolu)) throw new Error('Kural öneki bulunamadı: ' + anayasaYolu + ' — depo kökünde AGENTS-en.md gerekli');
  if (!fs.existsSync(talimatYolu)) throw new Error('Talimat dosyası bulunamadı: ' + talimatYolu + ' — blok kaynağı gerekli');
  const onek = fs.readFileSync(anayasaYolu, 'utf8').replace(/\r\n?/g, '\n').trim();
  const bloklar = [{ ad: KURAL_BLOK_ADI, metin: kuralBlokMetni(talimatYolu) }];
  const kullaniciOnayi = secenek.kullaniciOnayi === true;
  const uyarilar = [];
  const ogeler = [];
  const opsiyonelSecim = Array.isArray(secenek.opsiyoneller) ? secenek.opsiyoneller : null;
  for (const platform of platformlar) {
    const yollar = PLATFORM_YOLLARI[platform];
    const yapYolu = path.join(ev, ...yollar.yapilandirma);
    const mevcutYap = yapilandirmaOku(yapYolu);
    const mevcutSunucular = mcpSunuculariniAl(mevcutYap, platform, yapYolu);
    const { hedefSunucular, kaldirilacakOpsiyonel } = hedefSunuculariCoz({ platform, env, kok, mevcutSunucular, opsiyonelSecim, uyarilar });
    if (!mevcutSunucular.fastsh) uyarilar.push(platform + ': fastsh MCP girdisi yok — kurucunun (fastsh install --with-rules) mülküdür, ajan-yaz yazmaz');
    const kaldirilacakSunucular = [...KALDIRILAN_SUNUCULAR, ...kaldirilacakOpsiyonel];
    const sunucuSonuc = mcpBirlestir(mevcutSunucular, hedefSunucular, kaldirilacakSunucular);
    const oge = {
      platform,
      tur: 'yapilandirma',
      yol: yapYolu,
      mevcutVar: fs.existsSync(yapYolu),
      hedefSunucular,
      kaldirilacakSunucular,
      sunucuDegisikligi: { eklenen: sunucuSonuc.eklenen, guncellenen: sunucuSonuc.guncellenen, ayni: sunucuSonuc.ayni, kaldirilan: sunucuSonuc.kaldirilan }
    };
    if (platform === 'zcode') zcodeOgesiniZenginlestir(oge, { env, kok, platform, mevcutYap, yapYolu, uyarilar });
    ogeler.push(oge);
    if (platform === 'antigravity') ogeler.push(antigravityKancaOgesi({ env, kok, platform, ev, yollar, uyarilar }));
    ogeler.push(kuralOgesiHazirla({ ev, yollar, platform, onek, bloklar, kullaniciOnayi, uyarilar }));
  }
  for (const oge of ogeler) {
    if (oge.tur === 'kural') continue;
    const sunucuDegisir = oge.sunucuDegisikligi ? oge.sunucuDegisikligi.eklenen.length + oge.sunucuDegisikligi.guncellenen.length + (oge.sunucuDegisikligi.kaldirilan || []).length > 0 : false;
    const kancaDegisir = oge.kancaDegisikligi
      ? oge.kancaDegisikligi.eklenen.length + oge.kancaDegisikligi.guncellenen.length + (oge.kancaDegisikligi.kaldirilan || []).length > 0
      : false;
    const eklentiDegisir = oge.eklentiDegisikligi
      ? oge.eklentiDegisikligi.eklenen.length + oge.eklentiDegisikligi.guncellenen.length > 0
      : false;
    oge.durum = !oge.mevcutVar ? 'ekleme' : (sunucuDegisir || kancaDegisir || eklentiDegisir ? 'guncelleme' : 'ayni');
  }
  const degisiklik = ogeler.filter((oge) => oge.durum === 'ekleme' || oge.durum === 'guncelleme' || oge.durum === 'yazilacak').length;
  return { olusturma: new Date().toISOString(), surum: secenek.surum || '', kok, ev, depo, platformlar, ogeler, uyarilar, degisiklik };
}

function zcodeHedefNesnesi(mevcut, oge) {
  const hedef = JSON.parse(JSON.stringify(mevcut));
  const mcp = nesneMi(hedef.mcp, 'mcp', oge.yol);
  const sunucuSonuc = mcpBirlestir(nesneMi(mcp.servers, 'mcp.servers', oge.yol), oge.hedefSunucular, oge.kaldirilacakSunucular || KALDIRILAN_SUNUCULAR);
  hedef.mcp = { ...mcp, servers: sunucuSonuc.sunucular };
  const hooks = nesneMi(hedef.hooks, 'hooks', oge.yol);
  const kancaSonuc = zcodeKancalariBirlestir(hooks.events, oge.hedefKancaGruplari);
  hedef.hooks = { ...hooks, enabled: true, events: kancaSonuc.events };
  const plugins = nesneMi(hedef.plugins, 'plugins', oge.yol);
  const enabledPlugins = { ...nesneMi(plugins.enabledPlugins, 'plugins.enabledPlugins', oge.yol) };
  for (const ad of ZCODE_KAPALI_EKLENTILER) enabledPlugins[ad] = false;
  hedef.plugins = { ...plugins, enabledPlugins };
  return hedef;
}

function mcpHedefNesnesi(mevcut, oge) {
  const hedef = JSON.parse(JSON.stringify(mevcut));
  const kaldirilacak = oge.kaldirilacakSunucular || KALDIRILAN_SUNUCULAR;
  if (oge.platform === 'antigravity') {
    hedef.mcpServers = mcpBirlestir(nesneMi(hedef.mcpServers, 'mcpServers', oge.yol), oge.hedefSunucular, kaldirilacak).sunucular;
    return hedef;
  }
  const mcp = nesneMi(hedef.mcp, 'mcp', oge.yol);
  hedef.mcp = { ...mcp, servers: mcpBirlestir(nesneMi(mcp.servers, 'mcp.servers', oge.yol), oge.hedefSunucular, kaldirilacak).sunucular };
  return hedef;
}

// Yazım sonrası doğrulama: yönetilen kısımlar yeniden okunur ve hedefle birebir karşılaştırılır.
function ogeyiDogrula(oge) {
  if (oge.tur === 'kural') return kuralOgesiniDogrula(oge);
  const yeniden = yapilandirmaOku(oge.yol);
  if (oge.tur === 'yapilandirma') {
    const sunucular = oge.platform === 'antigravity'
      ? nesneMi(yeniden.mcpServers, 'mcpServers', oge.yol)
      : nesneMi(nesneMi(yeniden.mcp, 'mcp', oge.yol).servers, 'mcp.servers', oge.yol);
    for (const [ad, hedefGirdi] of Object.entries(oge.hedefSunucular)) {
      if (!isDeepStrictEqual(sunucular[ad], hedefGirdi)) return 'MCP girdisi doğrulanamadı: ' + ad + ' — ' + oge.yol;
    }
    for (const ad of [...KALDIRILAN_SUNUCULAR, ...(oge.kaldirilacakSunucular || [])]) {
      if (Object.hasOwn(sunucular, ad)) return 'Kaldırılan MCP girdisi hâlâ var: ' + ad + ' — ' + oge.yol;
    }
    if (oge.platform === 'zcode') {
      const hooks = nesneMi(yeniden.hooks, 'hooks', oge.yol);
      if (hooks.enabled !== true) return 'hooks.enabled true değil: ' + oge.yol;
      const tekrar = zcodeKancalariBirlestir(hooks.events, oge.hedefKancaGruplari);
      if (tekrar.eklenen.length + tekrar.guncellenen.length + tekrar.kaldirilan.length > 0) return 'Kanca grupları doğrulanamadı: ' + oge.yol;
    }
    return '';
  }
  if (yeniden[ANTIGRAVITY_KANCA_ADI] === undefined) return ANTIGRAVITY_KANCA_ADI + ' kancası doğrulamada yok: ' + oge.yol;
  const tekrar = antigravityKancalariBirlestir(yeniden, oge.hedefKancalar);
  return tekrar.eklenen.length + tekrar.guncellenen.length === 0 ? '' : 'Kanca dosyası yazım sonrası hedefe eşit değil: ' + oge.yol;
}

function manifestOgeleriniEkle(sunucular, dosyalar, kancalar, oge) {
  const yollar = PLATFORM_YOLLARI[oge.platform];
  const goreli = oge.tur === 'kancalar' ? yollar.kancalar : oge.tur === 'kural' ? yollar.kural : yollar.yapilandirma;
  if (!dosyalar.some((kayit) => kayit.platform === oge.platform && kayit.tur === oge.tur)) {
    dosyalar.push({ platform: oge.platform, tur: oge.tur, goreli });
  }
  if (oge.tur === 'kural' && oge.ekYol && yollar.ekKural && !dosyalar.some((kayit) => kayit.platform === oge.platform && kayit.tur === 'ekKural')) {
    dosyalar.push({ platform: oge.platform, tur: 'ekKural', goreli: yollar.ekKural });
  }
  if (oge.hedefSunucular) {
    for (const ad of Object.keys(oge.hedefSunucular)) {
      if (!sunucular.some((kayit) => kayit.platform === oge.platform && kayit.ad === ad)) sunucular.push({ platform: oge.platform, ad });
    }
  }
  if (oge.platform === 'zcode' && oge.hedefKancaGruplari) {
    for (const [olay, gruplar] of Object.entries(oge.hedefKancaGruplari)) {
      for (const grup of gruplar) {
        const tur = kancaGrupTuru(grup);
        if (!kancalar.some((kayit) => kayit.platform === 'zcode' && kayit.olay === olay && kayit.tur === tur)) kancalar.push({ platform: 'zcode', olay, tur });
      }
    }
  }
  if (oge.tur === 'kancalar' && !kancalar.some((kayit) => kayit.platform === 'antigravity' && kayit.ad === ANTIGRAVITY_KANCA_ADI)) {
    kancalar.push({ platform: 'antigravity', ad: ANTIGRAVITY_KANCA_ADI });
  }
}

export function uygula(plan, baglam = {}) {
  const kok = baglam.kok || plan.kok;
  const env = baglam.env || process.env;
  // Yazma kapısı: plana giren sunucuların tarifleri ve kok betikleri denetlenir; biri eksikse hiçbir şeye yazılmaz.
  for (const platform of plan.platformlar) {
    const yapOgesi = plan.ogeler.find((oge) => oge.platform === platform && oge.tur === 'yapilandirma');
    for (const ad of Object.keys((yapOgesi && yapOgesi.hedefSunucular) || {})) sunucuTarifiCoz(ad, { env, kok, platform });
  }
  const betikler = ['yerel/yerel-araclar.mjs', 'tarayici/tarayici.mjs', 'tarayici/cekirdek.mjs', 'tarayici/komut.mjs', 'tarayici/disarida.mjs'];
  if (plan.platformlar.includes('antigravity') || plan.platformlar.includes('zcode')) betikler.push('kapanis-denetle.mjs');
  for (const parca of betikler) {
    const yol = path.join(kok, ...parca.split('/'));
    if (!fs.existsSync(yol)) throw new Error('Önkoşul betiği bulunamadı: ' + parca + ' (aranan: ' + yol + ') — uygula hiçbir şeye yazmadı');
  }
  const damga = yedekDami();
  const yazilan = [];
  const yazilanOgeler = [];
  const yedekler = [];
  const atlanan = [];
  const dogrulama = [];
  for (const oge of plan.ogeler) {
    const mevcutVar = fs.existsSync(oge.yol);
    let durum = '';
    let hedefMetin = '';
    let notlar = [];
    if (oge.tur === 'kural') {
      const hesap = kuralDosyasiHesapla(kuralYoluOku(oge), { onek: oge.onek, bloklar: oge.bloklar, kullaniciOnayi: oge.kullaniciOnayi });
      durum = hesap.durum;
      hedefMetin = hesap.metin;
      notlar = hesap.notlar;
      if (oge.ekYol && durum !== 'atlandi') {
        kuralParcaliUygula(oge, hedefMetin, { kok, damga, yedekler, yazilan, yazilanOgeler, dogrulama });
        continue;
      }
    } else {
      const mevcut = yapilandirmaOku(oge.yol);
      let hedefNesne;
      let degisiklikVar;
      if (oge.tur === 'yapilandirma' && oge.platform === 'zcode') {
        hedefNesne = zcodeHedefNesnesi(mevcut, oge);
        degisiklikVar = !isDeepStrictEqual(hedefNesne, mevcut);
      } else if (oge.tur === 'yapilandirma') {
        hedefNesne = mcpHedefNesnesi(mevcut, oge);
        degisiklikVar = !isDeepStrictEqual(hedefNesne, mevcut);
      } else {
        const birlesim = antigravityKancalariBirlestir(mevcut, oge.hedefKancalar);
        hedefNesne = birlesim.kancalar;
        degisiklikVar = birlesim.eklenen.length + birlesim.guncellenen.length > 0;
      }
      durum = !mevcutVar ? 'ekleme' : (degisiklikVar ? 'guncelleme' : 'ayni');
      hedefMetin = JSON.stringify(hedefNesne, null, 2) + '\n';
    }
    if (durum === 'ayni') continue;
    if (durum === 'atlandi') {
      atlanan.push({ platform: oge.platform, tur: oge.tur, yol: oge.yol, notlar });
      continue;
    }
    let yedekYolu = '';
    if (mevcutVar) yedekYolu = yedekle(kok, damga, oge.yol, oge.platform);
    atomicYaz(oge.yol, hedefMetin);
    yazilan.push({ platform: oge.platform, tur: oge.tur, durum, yol: oge.yol });
    yazilanOgeler.push(oge);
    if (yedekYolu) yedekler.push({ damga, platform: oge.platform, dosya: path.basename(oge.yol), yedek: yedekYolu });
    const sorun = ogeyiDogrula(oge);
    if (sorun) dogrulama.push({ yol: oge.yol, yedek: yedekYolu, mesaj: sorun });
  }
  kurulumGuncelle(kok, (manifest) => {
    if (plan.surum) manifest.surum = plan.surum;
    for (const platform of plan.platformlar) if (!manifest.platformlar.includes(platform)) manifest.platformlar.push(platform);
    const sunucular = [...manifest.sunucular];
    const dosyalar = [...manifest.dosyalar];
    const kancalar = [...manifest.kancalar];
    for (const oge of yazilanOgeler) manifestOgeleriniEkle(sunucular, dosyalar, kancalar, oge);
    const kaldirilanSunucular = new Set([...KALDIRILAN_SUNUCULAR, ...yazilanOgeler.flatMap((oge) => oge.kaldirilacakSunucular || [])]);
    manifest.sunucular = sunucular.filter((kayit) => !kaldirilanSunucular.has(kayit.ad));
    manifest.dosyalar = dosyalar;
    manifest.kancalar = kancalar;
    for (const yedek of yedekler) {
      if (!manifest.yedekler.some((kayit) => kayit.damga === yedek.damga && kayit.yedek === yedek.yedek)) manifest.yedekler.push(yedek);
    }
  });
  return { kok, damga, yazilan, yedekler, atlanan, dogrulama };
}

function manifestNormalle(manifest) {
  const kaynak = nesneMi(manifest, 'kurulum manifesti', 'kurulum.json');
  const duzelti = {};
  for (const alan of MANIFEST_ALANLARI) {
    const deger = kaynak[alan];
    if (alan === 'surum' || alan === 'olusturma' || alan === 'guncelleme') duzelti[alan] = typeof deger === 'string' ? deger : '';
    else duzelti[alan] = Array.isArray(deger) ? [...deger] : [];
  }
  return duzelti;
}

export function kurulumOku(kok) {
  return manifestNormalle(yapilandirmaOku(path.join(kok, 'kurulum.json')));
}

export function kurulumGuncelle(kok, islev) {
  const manifest = kurulumOku(kok);
  islev(manifest);
  if (!manifest.olusturma) manifest.olusturma = new Date().toISOString();
  manifest.guncelleme = new Date().toISOString();
  const sirali = {};
  for (const alan of MANIFEST_ALANLARI) sirali[alan] = manifest[alan];
  atomicYaz(path.join(kok, 'kurulum.json'), JSON.stringify(sirali, null, 2) + '\n');
  return sirali;
}

function maskelemeListesi(baglam) {
  const liste = [];
  if (baglam.ev) {
    liste.push([baglam.ev, '%USERPROFILE%']);
    liste.push([String(baglam.ev).replace(/\\/g, '/'), '%USERPROFILE%/']);
  }
  const env = baglam.env || {};
  for (const [anahtar, etiket] of [['LOCALAPPDATA', '%LOCALAPPDATA%'], ['APPDATA', '%APPDATA%']]) {
    const deger = typeof env[anahtar] === 'string' ? env[anahtar] : '';
    if (!deger) continue;
    liste.push([deger, etiket]);
    liste.push([deger.replace(/\\/g, '/'), etiket + '/']);
  }
  return liste.sort((a, b) => b[0].length - a[0].length);
}

function maskeleMetin(metin, maskeListesi) {
  let sonuc = String(metin);
  for (const [kaynak, etiket] of maskeListesi) sonuc = sonuc.split(kaynak).join(etiket);
  return sonuc;
}

function platformSecimi(dizgi) {
  const liste = dizgi ? String(dizgi).split(',').map((parca) => parca.trim()).filter(Boolean) : [...PLATFORM_ADLARI];
  if (!liste.length) {
    console.error('Kullanım hatası: --platform boş olamaz (beklenen: ' + PLATFORM_ADLARI.join(', ') + ')');
    process.exit(2);
  }
  for (const platform of liste) {
    if (!PLATFORM_ADLARI.includes(platform)) {
      console.error('Kullanım hatası: bilinmeyen platform "' + platform + '" (beklenen: ' + PLATFORM_ADLARI.join(', ') + ')');
      process.exit(2);
    }
  }
  return liste;
}

function planYaz(plan, yaz) {
  yaz('ajan-yaz planı — platformlar: ' + plan.platformlar.join(', ') + ' — sürüm: ' + (plan.surum || '(yok)'));
  for (const oge of plan.ogeler) yaz('- ' + oge.platform + ' ' + oge.tur + ': ' + oge.durum + ' — ' + oge.yol);
  for (const uyari of plan.uyarilar) yaz('Uyarı: ' + uyari);
  yaz(plan.degisiklik > 0 ? 'değişiklik: ' + plan.degisiklik : 'değişiklik yok');
}

function uygulaYaz(sonuc, yaz, maskeListesi) {
  for (const oge of sonuc.yazilan) yaz('Yazıldı: ' + oge.platform + ' ' + oge.tur + ' (' + oge.durum + ') — ' + oge.yol);
  for (const yedek of sonuc.yedekler) yaz('Yedeklendi: ' + yedek.yedek);
  for (const atlanan of sonuc.atlanan) {
    yaz('Atlandı: ' + atlanan.platform + ' ' + atlanan.tur + ' — ' + atlanan.yol + (atlanan.notlar.length ? ' (' + atlanan.notlar.join('; ') + ')' : ''));
  }
  for (const hata of sonuc.dogrulama) {
    console.error(maskeleMetin('Doğrulama hatası: ' + hata.mesaj + (hata.yedek ? ' — yedek: ' + hata.yedek : ''), maskeListesi));
  }
  yaz('Doğrulama: ' + (sonuc.dogrulama.length ? 'başarısız' : 'tamam') + ' — yazılan dosya: ' + sonuc.yazilan.length + ', atlanan: ' + sonuc.atlanan.length);
  yaz('Manifest güncellendi: ' + path.join(sonuc.kok, 'kurulum.json'));
  if (sonuc.dogrulama.length) process.exitCode = 1;
}

function aracDizgisiCoz(dizgi) {
  const parcalar = String(dizgi).split(':');
  const ad = parcalar[0] ? parcalar[0].trim() : '';
  const yontem = parcalar[1] ? parcalar[1].trim() : '';
  const surum = parcalar[2] ? parcalar[2].trim() : '';
  if (parcalar.length < 2 || parcalar.length > 3 || !ad || !yontem) {
    console.error('Kullanım hatası: --arac biçimi ad:yöntem[:sürüm] olmalı — "' + dizgi + '"');
    process.exit(2);
  }
  return { ad, yontem, surum };
}

function becerileriTara(kaynak, surum) {
  if (!fs.existsSync(kaynak) || !fs.statSync(kaynak).isDirectory()) throw new Error('Beceri kaynak dizini bulunamadı: ' + kaynak);
  const beceriler = [];
  for (const ad of fs.readdirSync(kaynak).sort()) {
    const yol = path.join(kaynak, ad);
    if (!fs.statSync(yol).isDirectory()) continue;
    if (!fs.existsSync(path.join(yol, 'SKILL.md'))) continue;
    beceriler.push({ ad, yontem: 'skill-kopya', surum: String(surum) });
  }
  return beceriler;
}

function aracBirlestir(araclar, arac) {
  const mevcut = araclar.find((kayit) => kayit.ad === arac.ad && kayit.yontem === arac.yontem);
  if (!mevcut) {
    araclar.push({ ...arac });
    return;
  }
  if (mevcut.surum !== arac.surum) mevcut.surum = arac.surum;
}

function becerileriBirlestir(araclar, beceriler) {
  const uyarilar = [];
  for (const beceri of beceriler) {
    const mevcut = araclar.find((kayit) => kayit.ad === beceri.ad && kayit.yontem === beceri.yontem);
    if (!mevcut) {
      araclar.push({ ...beceri });
      continue;
    }
    if (mevcut.surum !== beceri.surum) {
      uyarilar.push('Beceri sürümü değişti: ' + beceri.ad + ' (' + (mevcut.surum || '-') + ' → ' + beceri.surum + ')');
      mevcut.surum = beceri.surum;
    }
  }
  return uyarilar;
}

function dizgiEkle(liste, deger) {
  if (!liste.includes(deger)) liste.push(deger);
}

function kayitKomutu(degerler, baglam, yaz) {
  const araclar = (degerler.arac || []).map((dizgi) => aracDizgisiCoz(dizgi));
  let beceriler = [];
  if (degerler['beceri-kaynagi']) {
    if (!degerler['kaynak-surum']) {
      console.error('Kullanım hatası: --beceri-kaynagi ile --kaynak-surum birlikte verilmeli');
      process.exit(2);
    }
    beceriler = becerileriTara(degerler['beceri-kaynagi'], degerler['kaynak-surum']);
  }
  const pathEkleri = degerler['path-eki'] || [];
  const kisayollar = degerler.kisayol || [];
  if (degerler.plan) {
    yaz('Kayıt planı (yazılmadı) — kok: ' + baglam.kok);
    for (const arac of araclar) yaz('araç: ' + arac.ad + ':' + arac.yontem + (arac.surum ? ':' + arac.surum : ''));
    for (const beceri of beceriler) yaz('beceri: ' + beceri.ad + ' (skill-kopya, sürüm ' + beceri.surum + ')');
    for (const eki of pathEkleri) yaz('PATH eki: ' + eki);
    for (const kisayol of kisayollar) yaz('kısayol: ' + kisayol);
    return;
  }
  let uyarilar = [];
  kurulumGuncelle(baglam.kok, (manifest) => {
    if (degerler.surum) manifest.surum = degerler.surum;
    for (const arac of araclar) aracBirlestir(manifest.araclar, arac);
    uyarilar = becerileriBirlestir(manifest.araclar, beceriler);
    for (const eki of pathEkleri) dizgiEkle(manifest.pathEkleri, eki);
    for (const kisayol of kisayollar) dizgiEkle(manifest.kisayolar, kisayol);
  });
  yaz('Manifest güncellendi: ' + path.join(baglam.kok, 'kurulum.json') + ' — araç: ' + (araclar.length + beceriler.length) + ', PATH eki: ' + pathEkleri.length + ', kısayol: ' + kisayollar.length);
  for (const uyari of uyarilar) yaz('Uyarı: ' + uyari);
}

function ana() {
  let degerler;
  let konumlar;
  try {
    const cozum = parseArgs({
      allowPositionals: true,
      options: {
        platform: { type: 'string' },
        kok: { type: 'string' },
        ev: { type: 'string' },
        depo: { type: 'string' },
        surum: { type: 'string' },
        opsiyoneller: { type: 'string' },
        arac: { type: 'string', multiple: true },
        'path-eki': { type: 'string', multiple: true },
        kisayol: { type: 'string', multiple: true },
        'beceri-kaynagi': { type: 'string' },
        'kaynak-surum': { type: 'string' },
        plan: { type: 'boolean' },
        json: { type: 'boolean' },
        maskesiz: { type: 'boolean' }
      }
    });
    degerler = cozum.values;
    konumlar = cozum.positionals;
  } catch (hata) {
    console.error('Kullanım hatası: ' + hata.message);
    console.error(KULLANIM);
    process.exit(2);
  }
  const kip = konumlar[0];
  if (!kip || !KIPLER.includes(kip)) {
    console.error('Kullanım hatası: kip ' + (kip ? '"' + kip + '" geçersiz' : 'eksik') + ' (plan|uygula|kayit)');
    console.error(KULLANIM);
    process.exit(2);
  }
  const baglam = {
    ev: degerler.ev ? path.resolve(degerler.ev) : os.homedir(),
    kok: degerler.kok ? path.resolve(degerler.kok) : varsayilanKok(),
    depo: degerler.depo ? path.resolve(degerler.depo) : path.resolve(fileURLToPath(import.meta.url), '..', '..'),
    env: process.env
  };
  const maskeListesi = degerler.maskesiz ? [] : maskelemeListesi(baglam);
  const yaz = (metin) => console.log(maskeleMetin(metin, maskeListesi));
  try {
    if (kip === 'kayit') {
      kayitKomutu(degerler, baglam, yaz);
      return;
    }
    const secenek = { platformlar: platformSecimi(degerler.platform), surum: degerler.surum || '', opsiyoneller: opsiyonellerCoz(degerler.opsiyoneller) };
    if (kip === 'plan') {
      const plan = planOlustur(baglam, secenek);
      if (degerler.json) yaz(JSON.stringify(plan, null, 2));
      else planYaz(plan, yaz);
      return;
    }
    const sonuc = uygula(planOlustur(baglam, secenek), baglam);
    uygulaYaz(sonuc, yaz, maskeListesi);
  } catch (hata) {
    console.error('Hata: ' + maskeleMetin(hata.message, maskeListesi));
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) ana();
