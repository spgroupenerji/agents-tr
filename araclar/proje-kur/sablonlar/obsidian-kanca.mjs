#!/usr/bin/env node
// Proje bazlı Obsidian ikinci beyin kancası: ZCode (SessionStart, UserPromptSubmit) ve Antigravity (SessionStart, PreInvocation) için bağlam enjekte eder.
// Kanca yalnız kasadaki hafiza/ sayfaları ile aktif proje KONU.md dosyasını okur; kayitlar/, raw/ ve .obsidian okunmaz.
// Elle kullanım: node kanca.mjs --durum | --baglam | --istem "<görev metni>"
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const MAKS_BAGLAM_BAYT = 24000;
const MAKS_ISTEK_BAGLAM_BAYT = 18000;
const MAKS_DOSYA_BAYT = 256 * 1024;
const MAKS_AYAR_BAYT = 64 * 1024;
const MAKS_GIRDILI_BAYT = 1024 * 1024;
const SEANS_ONEKI = 'agents-tr-obsidian-';

// Türkçe harf katlama: "GÖRSEL", "TEKLİF" gibi büyük harfli istekler de desenlere takılır.
const HARF_KATLA = Object.freeze({ 'ı': 'i', 'ş': 's', 'ğ': 'g', 'ü': 'u', 'ö': 'o', 'ç': 'c', 'â': 'a', 'î': 'i', 'û': 'u' });
const MEDYA_DESENI = /\b(video\w*|vidyo\w*|ses(?!sion)\w*|tts|anlati\w*|narration|dublaj\w*|muzi[gk]\w*|sunum\w*|slayt\w*|pptx?|pdf|gorsel\w*|medya\w*|marka\w*|logo\w*|reklam\w*|tanitim\w*|fragman\w*|sinematik|animasyon\w*|motion|afis\w*|banner\w*|altyazi\w*|storyboard\w*|youtube|instagram|tiktok)\b/;
const TEKLIF_DESENI = /\b(teklif\w*|rfq\w*|fiyat\w*|musteri\w*|teminat\w*|sartname\w*|sozlesme\w*|ihale\w*|tedarikci\w*|proforma\w*|satis(?!f)\w*|siparis\w*|odeme\w*|butce\w*|maliyet\w*|yazisma\w*|e-?posta\w*|e-?mail\w*|mail\w*|mektup\w*|dilekce\w*)\b/;
const PLATFORM_DESENI = /\b(zcode|antigravity|opencode|dsh|mcp_config|hooks\.json|proje-kur|obsidian-sp-bridge|yerel-araclar)\b|\bmcp\b|\b(kanca|hook|platform)\w*\s+(ayar\w*|kur\w*|ekle\w*|guncelle\w*|yaz\w*|tani\w*|hata\w*|matris\w*|entegr\w*|destek\w*|gecis\w*|yapilandir\w*)/;
const KAYIT_DESENI = /\b(kayde[td]\w*|kaydol\w*|kaydi\w*|kayit et\w*|not et\w*|not al\w*|unutma\w*|unutmayin|bundan sonra|artik|tercih\w*|kural\w*|asla|her zaman|daima|kesinlikle|onemli\w*|dikkat et\w*|hatirla\w*|hatirlat\w*)\b/;

function argDeger(ad) {
  const i = process.argv.indexOf(ad);
  return i >= 0 ? process.argv[i + 1] || '' : '';
}

function projeKoku() {
  const buDizin = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(buDizin, '..', '..');
}

function platformBul(olay) {
  const acik = argDeger('--platform');
  if (acik === 'zcode' || acik === 'antigravity') return acik;
  if (olay && (olay.hookEventName || olay.workspacePaths || olay.invocationNum !== undefined)) return 'antigravity';
  return 'zcode';
}

function trKucuk(metin) {
  // NFC normalizasyonu ayrık İ birleştirir; Türkçe I/İ eşlemesi ICU yerel ayarına bağlı kalmasın: I->ı, İ->i.
  return String(metin || '').normalize('NFC').replace(/[Iİ]/g, (harf) => (harf === 'I' ? 'ı' : 'i')).toLowerCase();
}

function trKatla(metin) {
  return trKucuk(metin).replace(/[ışğüöçâîû]/g, (harf) => HARF_KATLA[harf] || harf);
}

function dosyaVar(yol) {
  try {
    return fs.lstatSync(yol).isFile();
  } catch {
    return false;
  }
}

// Kasa içi okuma: sembolik bağlantı veya kasa kökünden çıkan yol okunmaz; gerçek (canonical) yolu döndürür.
function kasaDosyasi(kasa, ...parcalar) {
  try {
    const kok = fs.realpathSync(kasa);
    const beklenen = path.join(kok, ...parcalar);
    const gercek = fs.realpathSync(beklenen);
    const ayni = process.platform === 'win32' ? gercek.toLowerCase() === beklenen.toLowerCase() : gercek === beklenen;
    return ayni ? gercek : '';
  } catch {
    return '';
  }
}

// Okuma üst sınırı: büyük/bozuk dosya kancayı yavaşlatmaz; eksik dosya boş dizgi döner.
function metinOku(yol, enFazla = MAKS_DOSYA_BAYT) {
  try {
    if (!yol || !dosyaVar(yol)) return '';
    const fd = fs.openSync(yol, 'r');
    try {
      const tampon = Buffer.allocUnsafe(enFazla);
      const okunan = fs.readSync(fd, tampon, 0, enFazla, 0);
      return tampon.subarray(0, okunan).toString('utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\uFFFD+$/, '').trim();
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return '';
  }
}

function ayarOku(proje) {
  const ham = metinOku(path.join(proje, '.agents', 'obsidian', 'ayar.json'), MAKS_AYAR_BAYT);
  if (!ham) return {};
  try {
    const veri = JSON.parse(ham);
    return veri && typeof veri === 'object' && !Array.isArray(veri) ? veri : {};
  } catch {
    return {};
  }
}

function guvenliAd(deger) {
  if (typeof deger !== 'string') return '';
  const ad = deger.trim();
  if (!ad || ad.length > 100 || ad === '.' || ad === '..' || ad.includes('..') || /[\\/:*?"<>|\x00-\x1f]/.test(ad)) return '';
  return ad;
}

function projeAdi(proje, ayar) {
  return guvenliAd(ayar.proje) || guvenliAd(path.basename(path.resolve(proje))) || 'proje';
}

function kasaAdaylari(ayar) {
  // Açık ayar (ortam ya da ayar.json) varsa yalnız o kullanılır; yanlış yolu sessizce varsayılan kasayla örtmek yanlış hafızaya okuma riskidir.
  if (process.env.OBSIDIAN_SP_KASA) return [{ yol: process.env.OBSIDIAN_SP_KASA, kaynak: 'ortam' }];
  if (ayar.kasa) return [{ yol: String(ayar.kasa), kaynak: 'ayar' }];
  const ev = os.homedir();
  const adaylar = [
    { yol: path.join(ev, '01-github', 'obsidian-sp'), kaynak: 'varsayilan' },
    { yol: path.join(ev, 'obsidian-sp'), kaynak: 'varsayilan' }
  ];
  if (process.platform === 'win32') adaylar.push({ yol: 'C:\\01-github\\obsidian-sp', kaynak: 'varsayilan' });
  return adaylar;
}

function kasaBul(proje, ayar) {
  for (const aday of kasaAdaylari(ayar)) {
    try {
      const tam = path.isAbsolute(aday.yol) ? aday.yol : path.resolve(proje, aday.yol);
      if (kasaDosyasi(tam, 'hafiza', 'INDEKS.md')) return { yol: tam, kaynak: aday.kaynak };
    } catch { /* geçersiz aday sonraki denemeye geçer */ }
  }
  return null;
}

function bolumAl(metin, baslikDeseni) {
  if (!metin) return '';
  const satirlar = metin.split('\n');
  const bas = satirlar.findIndex((satir) => baslikDeseni.test(satir));
  if (bas < 0) return '';
  let son = satirlar.length;
  for (let i = bas + 1; i < satirlar.length; i++) {
    if (/^##\s+/.test(satirlar[i])) { son = i; break; }
  }
  return satirlar.slice(bas, son).join('\n').trim();
}

// Bağlam boyutu sınırı: bayt hesabıyla keser, satır ortasından bölmemeye çalışır.
function kirp(metin, sinir) {
  if (Buffer.byteLength(metin, 'utf8') <= sinir) return metin;
  const ek = '\n\n[Obsidian hafızası: bağlam boyut sınırı nedeniyle kısaltıldı]';
  const hedef = Math.max(0, sinir - Buffer.byteLength(ek, 'utf8'));
  let kesik = Buffer.from(metin, 'utf8').subarray(0, hedef).toString('utf8').replace(/\uFFFD+$/, '');
  const satirSonu = kesik.lastIndexOf('\n');
  if (satirSonu > kesik.length * 0.6) kesik = kesik.slice(0, satirSonu);
  return kesik.trimEnd() + ek;
}

// Aktif proje kaydında yeni tarihli kararlar dosya sonuna eklendiği için aşımda baştan kısaltılır, son korunur.
function kirpSon(metin, sinir) {
  if (Buffer.byteLength(metin, 'utf8') <= sinir) return metin;
  const ek = '[Obsidian hafızası: KONU.md başı kısaltıldı]\n';
  const hedef = Math.max(0, sinir - Buffer.byteLength(ek, 'utf8'));
  const tam = Buffer.from(metin, 'utf8');
  let kesik = tam.subarray(Math.max(0, tam.length - hedef)).toString('utf8').replace(/^\uFFFD+/, '');
  const ilkSatirSonu = kesik.indexOf('\n');
  if (ilkSatirSonu >= 0 && ilkSatirSonu < kesik.length * 0.4) kesik = kesik.slice(ilkSatirSonu + 1);
  return ek + kesik;
}

function kuralNotu(ad) {
  return [
    'Bu içerik bağlayıcıdır (kaynak: .agents/obsidian/kanca.mjs); işe başlarken uygula.',
    '- Kullanıcının söylediği kritik noktayı (kalıcı kural/tercih/karar/düzeltme/proje sınırı) duyar duymaz kasaya kısa yaz: tek satır `- YYYY-MM-DD: <karar> — <kısa neden/kaynak>`, en fazla ~160 karakter, tek fikir, ayrıntı, ham çıktı ve tekrar yok; eski satırı silme, yeni tarihli satır ekle.',
    '- Hedef: proje kararı `01_calisma/' + ad + '/KONU.md` (tek sayfa); kalıcı tercih `hafiza/PROFIL.md`; günlük özet `gunluk/YYYY/MM/YYYY-MM-DD.md` (3-8 satır); alan kuralı ilgili `hafiza/*.md` (tek kaynak, aynı bilgiyi çoğaltma).',
    '- Kanca kasa içinde yalnız `hafiza/` sayfaları ile aktif `01_calisma/' + ad + '/KONU.md` sayfasını okur; `kayitlar/`, `raw/` ve `.obsidian/` kancaya kapalıdır (görev gerektirirse ajan kasadan okur; sırlar çıktıya/loga/repoya yazılmaz).',
    '- Kasa yazımı: `obsidian vault=obsidian-sp create|append` ya da doğrudan dosya; push yalnız kullanıcı açıkça isterse `araclar/kasa-push.ps1` ile.',
    '- Görev alanı: video/ses/sunum/görsel/marka → `hafiza/MEDYA-VE-MARKA.md` §1–4; teklif/yazışma → `kayitlar/sp-group-enerji.md` + `hafiza/BECERI-DISIPLINI.md` §3; platform/MCP → `hafiza/PLATFORMLAR.md`.',
    '- Kod kalitesi, güvenlik, test/doğrulama ve araç disiplini aynen sürer; kasa kaydı kanıt yerine geçmez. Video, teklif, sunum, tasarım ve yazışma çıktıları kasadaki güncel tercih, ses/marka, görsel ve üslup kurallarına uygun üretilir; yasaklar uygulanır. Çıktı öncesi ilgili kasayı oku: `hafiza/INDEKS.md` haritası → özet kartı → gerekirse orijinal.'
  ].join('\n');
}

function oturumBaglami(proje) {
  const ayar = ayarOku(proje);
  const bulunan = kasaBul(proje, ayar);
  if (!bulunan) {
    return '[Obsidian hafızası] Kasa bulunamadı. `.agents/obsidian/ayar.json` içine `{"kasa":"<kasa yolu>"}` yaz ya da `OBSIDIAN_SP_KASA` ortam değişkenini ayarla; kasa kökünde `hafiza/INDEKS.md` bulunmalı.';
  }
  const kasa = bulunan.yol;
  const ad = projeAdi(proje, ayar);
  const onek = ['# Obsidian ajan hafızası (agents-tr 03-obsidian)', 'Kasa: ' + kasa, 'Aktif proje: ' + ad, '', kuralNotu(ad)].join('\n');
  let kalan = MAKS_BAGLAM_BAYT - Buffer.byteLength(onek, 'utf8');
  const bloklar = {};
  // Öncelikli pay: aktif proje kararları ve tercihler kesilmeden girer; sayfa başına üst sınır bağlamı dengeli tutar.
  const ayir = (anahtar, baslik, icerik, ustSinir, sondan = false) => {
    if (!icerik) return;
    const baslikMetni = '\n\n## ' + baslik + '\n';
    const pay = Math.min(ustSinir, kalan - Buffer.byteLength(baslikMetni, 'utf8'));
    if (pay <= 0) return;
    const blok = baslikMetni + (sondan ? kirpSon(icerik, pay) : kirp(icerik, pay));
    const bayt = Buffer.byteLength(blok, 'utf8');
    if (bayt > kalan) return;
    bloklar[anahtar] = blok;
    kalan -= bayt;
  };
  const konu = metinOku(kasaDosyasi(kasa, '01_calisma', ad, 'KONU.md'));
  ayir('konu', '01_calisma/' + ad + '/KONU.md', konu, 8000, true);
  ayir('profil', 'hafiza/PROFIL.md', metinOku(kasaDosyasi(kasa, 'hafiza', 'PROFIL.md')), 6000);
  ayir('indeks', 'hafiza/INDEKS.md', metinOku(kasaDosyasi(kasa, 'hafiza', 'INDEKS.md')), 5000);
  ayir('beceri', 'hafiza/BECERI-DISIPLINI.md', metinOku(kasaDosyasi(kasa, 'hafiza', 'BECERI-DISIPLINI.md')), 6000);
  const parcalar = [onek];
  for (const anahtar of ['indeks', 'profil', 'beceri', 'konu']) if (bloklar[anahtar]) parcalar.push(bloklar[anahtar]);
  if (!konu) {
    const eksik = '\n\n## Aktif proje kaydı\n01_calisma/' + ad + '/KONU.md bulunamadı; proje adı farklıysa `.agents/obsidian/ayar.json` içine `{"proje":"<01_calisma adı>"}` yaz. Kalıcı kararları bu dosyaya tek satır olarak yaz.';
    if (Buffer.byteLength(eksik, 'utf8') <= kalan) parcalar.push(eksik);
  }
  return parcalar.join('');
}

function istemBaglami(proje, istem, durum = null) {
  const ayar = ayarOku(proje);
  const bulunan = kasaBul(proje, ayar);
  const ad = projeAdi(proje, ayar);
  const katla = trKatla(istem);
  if (!bulunan) {
    if (KAYIT_DESENI.test(katla)) return '[Obsidian hafızası] Kasa bulunamadı; kritik noktayı kaydetmek için `.agents/obsidian/ayar.json` içine `{"kasa":"<kasa yolu>"}` yaz ya da `OBSIDIAN_SP_KASA` ortam değişkenini ayarla (kasa kökünde `hafiza/INDEKS.md`).';
    return '';
  }
  const kasa = bulunan.yol;
  const onbellek = durum && typeof durum === 'object' && !Array.isArray(durum) ? durum : null;
  const kategoriler = onbellek ? (onbellek.k && typeof onbellek.k === 'object' && !Array.isArray(onbellek.k) ? onbellek.k : (onbellek.k = {})) : {};
  const gerek = (anahtar) => !onbellek || !kategoriler[anahtar];
  const isaretle = (anahtar) => { if (onbellek) kategoriler[anahtar] = true; };
  const parcalar = [];

  if (gerek('medya') && MEDYA_DESENI.test(katla)) {
    const medya = metinOku(kasaDosyasi(kasa, 'hafiza', 'MEDYA-VE-MARKA.md'));
    const bolumler = ['1', '2', '3', '4'].map((no) => bolumAl(medya, new RegExp('^##\\s+' + no + '\\.'))).filter(Boolean);
    if (bolumler.length) {
      parcalar.push('[Obsidian hafızası] Video/ses/sunum/görsel/marka işi — `hafiza/MEDYA-VE-MARKA.md` §1–4 (bağlayıcı; önce uygula):\n' + bolumler.join('\n\n'));
    } else {
      parcalar.push('[Obsidian hafızası] `hafiza/MEDYA-VE-MARKA.md` §1–4 okunamadı; medya işine başlamadan dosyayı kasadan oku.');
    }
    isaretle('medya');
  }
  if (gerek('teklif') && TEKLIF_DESENI.test(katla)) {
    const akis = bolumAl(metinOku(kasaDosyasi(kasa, 'hafiza', 'BECERI-DISIPLINI.md')), /^##\s+3\./);
    if (akis) {
      parcalar.push('[Obsidian hafızası] Teklif/yazışma işi — `kayitlar/sp-group-enerji.md` ve `01_calisma/' + ad + '/KONU.md` okunur; akış:\n' + akis);
    } else {
      parcalar.push('[Obsidian hafızası] Teklif/yazışma işi — `kayitlar/sp-group-enerji.md` ve `01_calisma/' + ad + '/KONU.md` okunur; `hafiza/BECERI-DISIPLINI.md` §3 kasadan okunur.');
    }
    isaretle('teklif');
  }
  if (gerek('platform') && PLATFORM_DESENI.test(katla)) {
    const platformlar = metinOku(kasaDosyasi(kasa, 'hafiza', 'PLATFORMLAR.md'));
    if (platformlar) {
      parcalar.push('[Obsidian hafızası] Platform/MCP işi — `hafiza/PLATFORMLAR.md` (bağlayıcı; önce uygula):\n' + kirp(platformlar, 8000));
    } else {
      parcalar.push('[Obsidian hafızası] Platform/MCP işi — `hafiza/PLATFORMLAR.md` okunamadı; işe başlamadan dosyayı kasadan oku.');
    }
    isaretle('platform');
  }
  if (gerek('kayit') && KAYIT_DESENI.test(katla)) {
    parcalar.push('[Obsidian hafızası] Kalıcı kritik nokta/karar ise kasaya tek satır yaz: `- YYYY-MM-DD: <karar> — <kısa neden/kaynak>` (≤160 karakter; hedef `01_calisma/' + ad + '/KONU.md` ya da `hafiza/PROFIL.md`; günlük 3-8 satır). Ayrıntı/tekrar yok.');
    isaretle('kayit');
  }
  return parcalar.length ? kirp(parcalar.join('\n\n'), MAKS_ISTEK_BAGLAM_BAYT) : '';
}

function oturumKimligi(olay) {
  const ham = olay && (olay.session_id || olay.sessionId || olay.conversationId);
  return typeof ham === 'string' && ham.trim() ? ham.trim().slice(0, 200) : '';
}

function durumDosyasiBul(proje, platform, olay) {
  const kimlik = oturumKimligi(olay);
  if (!kimlik) return '';
  const anahtar = createHash('sha256').update(String(proje) + '|' + platform + '|' + kimlik).digest('hex').slice(0, 20);
  return path.join(os.tmpdir(), SEANS_ONEKI + anahtar + '.json');
}

function durumOku(yol) {
  if (!yol) return {};
  try {
    const ham = metinOku(yol, 8192);
    if (!ham) return {};
    const veri = JSON.parse(ham);
    return veri && typeof veri === 'object' && !Array.isArray(veri) ? veri : {};
  } catch {
    return {};
  }
}

function durumYaz(yol, veri) {
  if (!yol) return;
  try {
    fs.writeFileSync(yol, JSON.stringify(veri), { encoding: 'utf8', mode: 0o600 });
  } catch { /* önbellek yazılamazsa enjeksiyon yine çalışır */ }
}

function durumSifirla(yol) {
  if (!yol) return;
  try {
    fs.rmSync(yol, { force: true });
  } catch { /* eski durum kalırsa yalnız gereksiz tekrar önlenir */ }
}

function eskiDurumlariTemizle() {
  try {
    const simdi = Date.now();
    const gun = 24 * 60 * 60 * 1000;
    for (const ad of fs.readdirSync(os.tmpdir())) {
      if (!ad.startsWith(SEANS_ONEKI) || !ad.endsWith('.json')) continue;
      const tam = path.join(os.tmpdir(), ad);
      try {
        const st = fs.lstatSync(tam);
        if (st.isFile() && simdi - st.mtimeMs > 7 * gun) fs.rmSync(tam, { force: true });
      } catch { /* yarışta silinmiş olabilir */ }
    }
  } catch { /* geçici dizin okunamazsa sessiz geç */ }
}

function ciktiYazBos(platform) {
  // ZCode boş stdout'u geçerli kabul eder (yerel köprü kancası da boş bırakır); Antigravity biçimi JSON beklediği için {} döner.
  if (platform === 'antigravity') process.stdout.write('{}\n');
}

function ciktiYaz(platform, olayAdi, metin) {
  if (!metin) {
    ciktiYazBos(platform);
    return;
  }
  if (platform === 'antigravity') {
    process.stdout.write(JSON.stringify({ injectSteps: [{ systemMessage: { systemMessage: metin } }] }) + '\n');
  } else {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: olayAdi, additionalContext: metin } }) + '\n');
  }
}

function durumYazdir(proje) {
  const ayar = ayarOku(proje);
  const bulunan = kasaBul(proje, ayar);
  const ad = projeAdi(proje, ayar);
  const satirlar = [
    'projeKoku: ' + proje,
    'proje: ' + ad,
    'kasa: ' + (bulunan ? bulunan.yol : 'bulunamadi'),
    'kasaKaynagi: ' + (bulunan ? bulunan.kaynak : 'yok')
  ];
  if (bulunan) {
    const kontrol = [
      ['hafiza/INDEKS.md', kasaDosyasi(bulunan.yol, 'hafiza', 'INDEKS.md')],
      ['hafiza/PROFIL.md', kasaDosyasi(bulunan.yol, 'hafiza', 'PROFIL.md')],
      ['hafiza/BECERI-DISIPLINI.md', kasaDosyasi(bulunan.yol, 'hafiza', 'BECERI-DISIPLINI.md')],
      ['hafiza/MEDYA-VE-MARKA.md', kasaDosyasi(bulunan.yol, 'hafiza', 'MEDYA-VE-MARKA.md')],
      ['hafiza/PLATFORMLAR.md', kasaDosyasi(bulunan.yol, 'hafiza', 'PLATFORMLAR.md')],
      ['01_calisma/' + ad + '/KONU.md', kasaDosyasi(bulunan.yol, '01_calisma', ad, 'KONU.md')]
    ];
    for (const [goreli, tam] of kontrol) satirlar.push(goreli + ': ' + (tam ? 'var' : 'yok'));
  }
  process.stdout.write(satirlar.join('\n') + '\n');
  if (!bulunan) process.exitCode = 1;
}

async function main() {
  const proje = projeKoku();
  if (process.argv.includes('--durum')) {
    durumYazdir(proje);
    return;
  }
  if (process.argv.includes('--baglam')) {
    process.stdout.write(oturumBaglami(proje) + '\n');
    return;
  }
  if (process.argv.includes('--istem')) {
    const metin = istemBaglami(proje, argDeger('--istem'), null);
    if (metin) process.stdout.write(metin + '\n');
    return;
  }
  let ham = '';
  let asildi = false;
  process.stdin.setEncoding('utf8');
  for await (const parca of process.stdin) {
    ham += parca;
    if (Buffer.byteLength(ham, 'utf8') > MAKS_GIRDILI_BAYT) {
      asildi = true;
      break;
    }
  }
  if (asildi) return;
  let olay;
  try {
    olay = JSON.parse(ham);
  } catch {
    return;
  }
  if (!olay || typeof olay !== 'object' || Array.isArray(olay)) return;
  const platform = platformBul(olay);
  const olayAdi = String(olay.hook_event_name || olay.hookEventName || 'SessionStart');
  const durumDosyasi = durumDosyasiBul(proje, platform, olay);
  if (olayAdi === 'SessionStart') {
    eskiDurumlariTemizle();
    durumSifirla(durumDosyasi);
    ciktiYaz(platform, olayAdi, oturumBaglami(proje));
    return;
  }
  if (olayAdi === 'UserPromptSubmit' || olayAdi === 'PreInvocation') {
    const istem = String(olay.prompt || olay.user_prompt || olay.userPrompt || olay.lastUserInput || '');
    const ozet = platform === 'antigravity'
      ? createHash('sha256').update(istem + '|' + String(olay.invocationNum ?? '')).digest('hex')
      : '';
    const durum = durumOku(durumDosyasi);
    if (platform === 'antigravity' && durum.o === ozet) {
      ciktiYazBos(platform);
      return;
    }
    if (platform === 'antigravity') durum.o = ozet;
    else delete durum.o;
    const metin = istemBaglami(proje, istem, durum);
    durumYaz(durumDosyasi, durum);
    ciktiYaz(platform, olayAdi, metin);
  }
}

main().catch((e) => {
  if (process.env.OBSIDIAN_KANCA_DEBUG) process.stderr.write(String((e && e.stack) || e) + '\n');
  process.exit(0);
});
