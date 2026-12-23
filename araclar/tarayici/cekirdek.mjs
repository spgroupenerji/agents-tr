import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

export const KOMUTLAR = Object.freeze(['ac', 'kapat', 'durum', 'kisayol']);
export const MOD_PAYLASILAN = 'paylasilan';
export const MOD_AYRI = 'ayri';
export const MOD_ELLE = 'elle';
export const EN_BUYUK_PORT = 65535;
export const VARSAYILAN_CHROME_PORTLARI = Object.freeze({ alt: 9222, ust: 9228 });
export const VARSAYILAN_KOPRU_BASLANGICLARI = Object.freeze({ dsh: 9232, zcode: 9236, antigravity: 9240, opencode: 9244, vscode: 9264, qoder: 9268, codebuddy: 9272, cline: 9276, codex: 9280, gemini: 9284 });
export const VARSAYILAN_GENEL_KOPRU_PORTLARI = Object.freeze({ alt: 9248, ust: 9260 });
export const KOPRU_GENISLIGI = 4;
export const DONGU_ADRESLERI = Object.freeze(['127.0.0.1', '::1']);
export const KILIT_ZAMAN_ASIMI_MS = 40000;
export const KILIT_BEKLEME_MS = 25000;
export const KILIT_OKUMA_DENEMESI = 5;
export const VARSAYILAN_CHROME_DEVTOOLS_SURUM = '1.15.0';
export const VARSAYILAN_PROFIL_ADI = 'varsayilan';
export const ACILIS_SURE_MS = 20000;
export const ACILIS_ADIM_MS = 500;
export const KAPATMA_SURE_MS = 5000;
export const KAPATMA_ZORLA_SURE_MS = 2000;
export const BEKLEME_ADIM_MS = 100;
export const SAGLIK_ZAMAN_ASIMI_MS = 2000;
export const JSON_GIRINTI = 2;
export const KOMUT_CIKTI_SINIRI_BAYT = 16777216;
export const SS_YOLLARI = Object.freeze(['ss', '/usr/sbin/ss', '/sbin/ss']);
export const SAHIP_DESENI = /^[\w.-]{1,64}$/;
export const SURUM_DESENI = /^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/;
export const KISAYOL_YERLERI = Object.freeze(['baslat', 'masaustu']);
export const KISAYOL_DOSYA_ADI = 'Test Chrome (ajanlar için).lnk';
const KISAYOL_ACIKLAMA = 'Ajanlara ayrılan test Chrome: uzaktan hata ayıklama portuyla başlatılır';
const KULLANICI_KISAYOL_AD_ONEKI = 'Chrome Test p';
const KULLANICI_KISAYOL_ACIKLAMA = 'Chrome Test: uzaktan hata ayıklama portuyla başlatılır';
const KISAYOL_ADI_DESENI = /^[^<>:"/\\|?*\x00-\x1f]+\.lnk$/i;
const KISAYOL_BETIK_ONEKI = 'agents-tr-kisayol-';
const KOMUT_DEGERLI_SECENEKLERI = Object.freeze({ ac: ['sahib', 'port'], kapat: ['sahib', 'pid'], durum: [], kisayol: ['yer', 'port'] });
const KOMUT_BAYRAK_SECENEKLERI = Object.freeze({ ac: ['ayri'], kapat: [], durum: [], kisayol: ['plan', 'sil'] });

// Programatik çağrıda da sahip adı dosya sistemi ve kira sözlüğü için güvenli kalır; `:` Windows profil yolunu kırar.
export function sahipTemizle(sahip) {
  return (typeof sahip === 'string' ? sahip : '').replace(/[^\w.-]/g, '-').slice(0, 64);
}

// Chrome'un uzaktan hata ayıklama bayrakları: denetçinin başlatma kodu ile kısayol bu tek işlevden beslenir.
export function hataAyiklamaBayraklari(port) {
  return ['--remote-debugging-port=' + port, '--remote-debugging-address=127.0.0.1'];
}

const KULLANIM = 'ac [--ayri] [--sahib kimlik] [--port N] | kapat --pid N [--sahib kimlik] | durum | kisayol [--yer baslat|masaustu] [--port N] [--plan] [--sil]';

const uyu = (ms) => new Promise((cozum) => setTimeout(cozum, ms));
const dize = (deger) => (typeof deger === 'string' ? deger.trim() : '');

function tamSayi(deger, ad, alt, ust) {
  const sayi = Number(deger);
  if (deger === '' || !Number.isInteger(sayi) || sayi < alt || sayi > ust) throw new Error(ad + ' geçersiz: ' + deger);
  return sayi;
}

// Komut satırını çözer; bilinmeyen ya da eksik seçenekler açıklayıcı hatayla reddedilir.
export function argumanlariCoz(ham) {
  const komut = ham[0] || '';
  if (!KOMUTLAR.includes(komut)) throw new Error('Komut geçersiz: ' + (komut || '(boş)') + '. Kullanım: ' + KULLANIM);
  const degerli = KOMUT_DEGERLI_SECENEKLERI[komut];
  const bayraklar = KOMUT_BAYRAK_SECENEKLERI[komut];
  const ayar = { komut, ayri: false, sahip: '', port: 0, pid: null };
  if (komut === 'kisayol') {
    ayar.yer = 'baslat';
    ayar.plan = false;
    ayar.sil = false;
  }
  for (let i = 1; i < ham.length; i++) {
    const arg = ham[i];
    const esitlik = arg.indexOf('=');
    const ad = arg.startsWith('--') ? arg.slice(2, esitlik < 0 ? undefined : esitlik) : '';
    if (bayraklar.includes(ad)) {
      if (esitlik >= 0) throw new Error('--' + ad + ' değer almaz. Kullanım: ' + KULLANIM);
      ayar[ad] = true;
      continue;
    }
    if (!degerli.includes(ad)) throw new Error('Bilinmeyen seçenek: ' + arg + '. Kullanım: ' + KULLANIM);
    const metin = esitlik < 0 ? ham[i + 1] : arg.slice(esitlik + 1);
    if (esitlik < 0) i++;
    if (metin === undefined || metin === '' || metin.startsWith('--')) throw new Error('--' + ad + ' için değer gerekli. Kullanım: ' + KULLANIM);
    if (ad === 'sahib') {
      if (!SAHIP_DESENI.test(metin)) throw new Error('Geçersiz --sahib değeri (1–64 karakter: harf, rakam, tire, nokta): ' + metin);
      ayar.sahip = metin;
    } else if (ad === 'port') {
      ayar.port = tamSayi(metin, '--port', komut === 'kisayol' ? 1 : 0, EN_BUYUK_PORT);
    } else if (ad === 'pid') {
      ayar.pid = tamSayi(metin, '--pid', 1, Number.MAX_SAFE_INTEGER);
    } else {
      if (!KISAYOL_YERLERI.includes(metin)) throw new Error('--yer geçersiz: ' + metin + ' (baslat ya da masaustu)');
      ayar.yer = metin;
    }
  }
  if (komut === 'kapat' && ayar.pid === null) throw new Error('kapat için --pid gerekli. Kullanım: ' + KULLANIM);
  if (komut === 'kisayol' && ayar.plan && ayar.sil) throw new Error('--plan ile --sil birlikte kullanılamaz. Kullanım: ' + KULLANIM);
  return ayar;
}

function kanonik(yol) {
  try {
    return fs.realpathSync.native(yol);
  } catch {
    return path.resolve(yol);
  }
}

// İki yolun aynı yürütülebilir dosyayı gösterip göstermediğini söyler; Windows ve macOS büyük/küçük harfe duyarsızdır.
export function yolEsit(a, b, platform = process.platform) {
  if (!a || !b) return false;
  const x = kanonik(a);
  const y = kanonik(b);
  return platform === 'linux' ? x === y : x.toLowerCase() === y.toLowerCase();
}

// Port aralığını doğrular: eksikse varsayılan alınır, sınırlar tam sayıdır ve alt üstü aşamaz.
function portAraligiDogrula(ham, varsayilan, ad) {
  const aralik = ham === undefined ? varsayilan : ham;
  if (!aralik || typeof aralik !== 'object') throw new Error('Config `' + ad + '` nesne olmalı: { "alt": ' + varsayilan.alt + ', "ust": ' + varsayilan.ust + ' }');
  const alt = tamSayi(aralik.alt, ad + '.alt', 1, EN_BUYUK_PORT);
  const ust = tamSayi(aralik.ust, ad + '.ust', 1, EN_BUYUK_PORT);
  if (alt > ust) throw new Error('Config ' + ad + ' geçersiz: ' + alt + '-' + ust);
  return { alt, ust };
}

// Ajan başına köprü başlangıç portlarını doğrular; verilmeyen ajan varsayılanında kalır, her ajan KOPRU_GENISLIGI ardışık port alır.
function kopruBaslangiclariDogrula(ham) {
  if (ham !== undefined && (!ham || typeof ham !== 'object' || Array.isArray(ham))) throw new Error('Config `kopruBaslangiclari` nesne olmalı: { "dsh": 9232 }');
  const sonuc = { ...VARSAYILAN_KOPRU_BASLANGICLARI };
  for (const [ajan, deger] of Object.entries(ham || {})) {
    if (ajan === '__proto__' || !SAHIP_DESENI.test(ajan)) throw new Error('Config `kopruBaslangiclari` anahtarı geçersiz (1–64 karakter: harf, rakam, tire, nokta): ' + ajan);
    sonuc[ajan] = tamSayi(deger, 'kopruBaslangiclari.' + ajan, 1, EN_BUYUK_PORT - KOPRU_GENISLIGI + 1);
  }
  return sonuc;
}

// Adlandırılmış port aralıklarının birbiriyle çakışmadığını doğrular: Chrome portu ile köprü portu, iki ajanın köprü aralığı aynı olamaz.
function cakismaDogrula(araliklar) {
  for (let i = 0; i < araliklar.length; i++) {
    for (let j = i + 1; j < araliklar.length; j++) {
      const [adA, a] = araliklar[i];
      const [adB, b] = araliklar[j];
      if (a.alt <= b.ust && b.alt <= a.ust) throw new Error('Config `' + adA + '` ile `' + adB + '` çakışıyor: ' + a.alt + '-' + a.ust + ' / ' + b.alt + '-' + b.ust);
    }
  }
}

// ~/.agents/tarayici.json içeriğini doğrular; eksik alanlara varsayılan değer verir.
export function configDogrula(ham, { kok = os.homedir(), mutlak = path.isAbsolute, platform = process.platform } = {}) {
  if (!ham || typeof ham !== 'object' || Array.isArray(ham)) throw new Error('Tarayıcı config bir nesne olmalı');
  if (ham.portAraligi !== undefined) throw new Error('Config `portAraligi` kaldırıldı: Chrome için `chromePortlari`, köprüler için `kopruBaslangiclari` ve `genelKopruPortlari` kullanın (KURULUM.md Aşama 3a)');
  const uygulama = dize(ham.uygulama);
  if (!uygulama || !mutlak(uygulama)) throw new Error('Config `uygulama` mutlak yol olmalı: ' + String(ham.uygulama));
  const yasakUygulama = dize(ham.yasakUygulama);
  if (yasakUygulama && !mutlak(yasakUygulama)) throw new Error('Config `yasakUygulama` mutlak yol olmalı: ' + yasakUygulama);
  if (yasakUygulama && yolEsit(uygulama, yasakUygulama, platform)) throw new Error('Config `uygulama` ile `yasakUygulama` aynı dosya olamaz: ' + uygulama);
  const hamSurum = dize(ham.chromeDevtoolsSurum) || VARSAYILAN_CHROME_DEVTOOLS_SURUM;
  if (!SURUM_DESENI.test(hamSurum)) throw new Error('Config `chromeDevtoolsSurum` geçersiz: ' + hamSurum);
  const chromeDevtoolsYolu = dize(ham.chromeDevtoolsYolu);
  if (chromeDevtoolsYolu && !mutlak(chromeDevtoolsYolu)) throw new Error('Config `chromeDevtoolsYolu` mutlak yol olmalı: ' + chromeDevtoolsYolu);
  const hamEk = ham.ekArgumanlar === undefined ? [] : ham.ekArgumanlar;
  if (!Array.isArray(hamEk) || hamEk.some((a) => typeof a !== 'string' || !a.trim())) throw new Error('Config `ekArgumanlar` boş olmayan dizgilerden oluşan dizi olmalı');
  const hamArkaPlan = ham.arkaPlanSekmeleri === undefined ? true : ham.arkaPlanSekmeleri;
  if (typeof hamArkaPlan !== 'boolean') throw new Error('Config `arkaPlanSekmeleri` doğru ya da yanlış olmalı: ' + String(ham.arkaPlanSekmeleri));
  const chromePortlari = portAraligiDogrula(ham.chromePortlari, VARSAYILAN_CHROME_PORTLARI, 'chromePortlari');
  const genelKopruPortlari = portAraligiDogrula(ham.genelKopruPortlari, VARSAYILAN_GENEL_KOPRU_PORTLARI, 'genelKopruPortlari');
  const kopruBaslangiclari = kopruBaslangiclariDogrula(ham.kopruBaslangiclari);
  cakismaDogrula([['chromePortlari', chromePortlari], ['genelKopruPortlari', genelKopruPortlari], ...Object.entries(kopruBaslangiclari).map(([ajan, bas]) => ['kopruBaslangiclari.' + ajan, { alt: bas, ust: bas + KOPRU_GENISLIGI - 1 }])]);
  return {
    uygulama,
    yasakUygulama,
    chromePortlari,
    kopruBaslangiclari,
    genelKopruPortlari,
    profilKok: dize(ham.profilKok) || path.join(kok, 'tarayici-profiller'),
    chromeDevtoolsSurum: hamSurum,
    chromeDevtoolsYolu,
    slim: ham.slim === true,
    headless: ham.headless === true,
    arkaPlanSekmeleri: hamArkaPlan,
    ekArgumanlar: [...hamEk]
  };
}

// npm genel kök adayları: `npm root -g` sonucunu komut çalıştırmadan bilinen kurulum konumlarından üretir.
export function npmGenelDizinleri({ env = process.env, platform = process.platform, kok = os.homedir(), varMi = fs.existsSync } = {}) {
  const adaylar = [];
  const ekle = (dizin) => {
    if (dizin && !adaylar.includes(dizin)) adaylar.push(dizin);
  };
  const appdata = typeof env.APPDATA === 'string' ? env.APPDATA.trim() : '';
  if (platform === 'win32') {
    if (appdata) ekle(path.join(appdata, 'npm', 'node_modules'));
    ekle(path.join(path.dirname(process.execPath), 'node_modules'));
  } else if (platform === 'darwin') {
    ekle('/usr/local/lib/node_modules');
    ekle('/opt/homebrew/lib/node_modules');
  } else {
    ekle('/usr/local/lib/node_modules');
    ekle('/usr/lib/node_modules');
  }
  const nvm = path.join(kok, '.nvm', 'versions', 'node');
  if (varMi(nvm)) {
    for (const surum of fs.readdirSync(nvm).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))) ekle(path.join(nvm, surum, 'lib', 'node_modules'));
  }
  return adaylar;
}

// Kurulu chrome-devtools-mcp sürümünü paket bildiriminden okur; çözülemezse boş dize döner.
export function kuruluDevtoolsSurumu({ dizinler = npmGenelDizinleri(), oku = (yol) => fs.readFileSync(yol, 'utf8') } = {}) {
  for (const dizin of dizinler) {
    try {
      const bildirim = JSON.parse(oku(path.join(dizin, 'chrome-devtools-mcp', 'package.json')));
      const surum = dize(bildirim.version);
      if (surum && SURUM_DESENI.test(surum)) return surum;
    } catch { /* sonraki aday dizin denenir */ }
  }
  return '';
}

// Config dosyasını okur; eksik alanlara varsayılan değer verir, chromeDevtoolsSurum verilmediyse kurulu paketten çözülür.
export function configDosyadanOku(kok, { kuruluSurum } = {}) {
  const yol = path.join(kok, 'tarayici.json');
  let ham;
  try {
    ham = fs.readFileSync(yol, 'utf8');
  } catch (e) {
    throw new Error('Tarayıcı config okunamadı (' + yol + '): ' + e.message);
  }
  let ayar;
  try {
    ayar = JSON.parse(ham.replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new Error('Tarayıcı config JSON çözülemedi (' + yol + '): ' + e.message);
  }
  if (ayar && typeof ayar === 'object' && !Array.isArray(ayar) && !dize(ayar.chromeDevtoolsSurum)) {
    ayar.chromeDevtoolsSurum = (kuruluSurum === undefined ? kuruluDevtoolsSurumu() : kuruluSurum) || VARSAYILAN_CHROME_DEVTOOLS_SURUM;
  }
  return configDogrula(ayar, { kok });
}

// Kısayol tanımı: .lnk yolu yer ile ev/APPDATA'dan belirlenir; bayraklar denetçinin başlatma bayraklarıyla aynıdır.
export function kisayolTanimi(config, { yer = 'baslat', port = 0, ad = KISAYOL_DOSYA_ADI, aciklama = KISAYOL_ACIKLAMA, ev = os.homedir(), appdata = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming') } = {}) {
  if (!KISAYOL_YERLERI.includes(yer)) throw new Error('Kısayol yeri geçersiz: ' + yer + ' (baslat ya da masaustu)');
  if (typeof ad !== 'string' || !KISAYOL_ADI_DESENI.test(ad)) throw new Error('Kısayol adı geçersiz: ' + ad + ' (.lnk uzantılı dosya adı olmalı)');
  const hedefPort = port ? tamSayi(port, 'port', 1, EN_BUYUK_PORT) : config.chromePortlari.alt;
  const dizin = yer === 'masaustu' ? path.join(ev, 'Desktop') : path.join(appdata, 'Microsoft', 'Windows', 'Start Menu', 'Programs');
  return { hedefYolu: path.join(dizin, ad), hedef: config.uygulama, argumanlar: hataAyiklamaBayraklari(hedefPort), aciklama };
}

// Kullanıcının kendi Chrome kısayolu: portu adda taşıyan ayrı ad ve açıklama.
export function kullaniciKisayolTanimi(config, secenekler = {}) {
  const hedefPort = secenekler.port ? tamSayi(secenekler.port, 'port', 1, EN_BUYUK_PORT) : config.chromePortlari.alt;
  return kisayolTanimi(config, { ...secenekler, ad: KULLANICI_KISAYOL_AD_ONEKI + hedefPort + '.lnk', aciklama: KULLANICI_KISAYOL_ACIKLAMA });
}

// PowerShell dizgesi kurar: tek tırnağı katlar, ASCII dışı her kod noktasını [char]0x… ile ekler; betik böylece salt ASCII kalır.
export function powershellDizesi(metin) {
  const parcalar = [];
  let tampon = '';
  for (const karakter of String(metin)) {
    const kod = karakter.codePointAt(0);
    if (kod < 0x80) {
      tampon += karakter === "'" ? "''" : karakter;
      continue;
    }
    if (tampon) {
      parcalar.push("'" + tampon + "'");
      tampon = '';
    }
    const birimler = kod > 0xFFFF ? [((kod - 0x10000) >> 10) + 0xD800, ((kod - 0x10000) & 0x3FF) + 0xDC00] : [kod];
    parcalar.push(birimler.map((birim) => '[char]0x' + birim.toString(16).toUpperCase().padStart(4, '0')).join(' + '));
  }
  if (tampon) parcalar.push("'" + tampon + "'");
  return parcalar.join(' + ') || "''";
}

// Kısayolu WScript.Shell ile yazan PowerShell betiği; CRLF satırsonlarıyla, BOM'suz ASCII olarak %TEMP%'e yazılır.
export function kisayolBetigi(tanim) {
  const satirlar = [
    "$ErrorActionPreference = 'Stop'",
    '$w = New-Object -ComObject WScript.Shell',
    '$k = $w.CreateShortcut(' + powershellDizesi(tanim.hedefYolu) + ')',
    '$k.TargetPath = ' + powershellDizesi(tanim.hedef),
    '$k.Arguments = ' + powershellDizesi(tanim.argumanlar.join(' ')),
    '$k.WorkingDirectory = ' + powershellDizesi(path.dirname(tanim.hedef)),
    '$k.Description = ' + powershellDizesi(tanim.aciklama),
    '$k.Save()',
    'if (-not (Test-Path -LiteralPath (' + powershellDizesi(tanim.hedefYolu) + '))) { throw ' + powershellDizesi('Kısayol dosyası oluşturulamadı') + ' }'
  ];
  return satirlar.join('\r\n') + '\r\n';
}

// Kısayolu yazar: betik %TEMP%'de üretilir, powershell.exe ile çalıştırılır ve silinir; hedef dosya oluşmazsa hata verilir.
export async function kisayolYaz(tanim, { platform = process.platform, gecici = os.tmpdir(), yaz = fs.writeFileSync, sil = fs.rmSync, dizinAc = fs.mkdirSync, varMi = fs.existsSync, kosuturucu } = {}) {
  if (platform !== 'win32') throw new Error('Kısayol yazımı yalnız Windows\'ta yapılabilir');
  dizinAc(path.dirname(tanim.hedefYolu), { recursive: true });
  const betikYolu = path.join(gecici, KISAYOL_BETIK_ONEKI + process.pid + '.ps1');
  yaz(betikYolu, kisayolBetigi(tanim), 'utf8');
  try {
    await (kosuturucu || ((argumanlar) => calistir('powershell', argumanlar)))(['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', betikYolu]);
  } catch (e) {
    throw new Error('Kısayol yazılamadı (' + betikYolu + '): ' + (e instanceof Error ? e.message : String(e)));
  } finally {
    sil(betikYolu, { force: true });
  }
  if (!varMi(tanim.hedefYolu)) throw new Error('Kısayol yazılamadı: ' + tanim.hedefYolu);
  return { ...tanim, yazildi: tanim.hedefYolu };
}

// Kısayolu kaldırır; olmayan kısayolda hata vermez.
export function kisayolSil(tanim, { varMi = fs.existsSync, sil = fs.rmSync } = {}) {
  const vardi = varMi(tanim.hedefYolu);
  if (vardi) sil(tanim.hedefYolu, { force: true });
  return { hedefYolu: tanim.hedefYolu, silindi: vardi };
}

function jsonOku(yol) {
  let ham;
  try {
    ham = fs.readFileSync(yol, 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw new Error('Kayıt dosyası okunamadı (' + yol + '): ' + e.message);
  }
  if (ham.charCodeAt(0) === 0xFEFF) ham = ham.slice(1);
  if (!ham.trim()) return [];
  try {
    const ayrilmis = JSON.parse(ham);
    const liste = Array.isArray(ayrilmis) ? ayrilmis : [ayrilmis];
    return liste.filter((k) => k && Number.isInteger(k.pid) && k.pid > 0 && Number.isInteger(k.port) && k.port >= 1 && k.port <= EN_BUYUK_PORT);
  } catch (e) {
    throw new Error('Kayıt dosyası JSON çözülemedi (' + yol + '): ' + e.message);
  }
}

// Kayıt dosyasını önce geçici dosyaya yazıp adlandırarak bozuk okumayı önler.
function jsonYaz(yol, nesne) {
  fs.mkdirSync(path.dirname(yol), { recursive: true });
  const gecici = yol + '.' + process.pid + '.tmp';
  fs.writeFileSync(gecici, JSON.stringify(nesne, null, JSON_GIRINTI) + '\n', 'utf8');
  fs.renameSync(gecici, yol);
}

// netstat (Windows), ss (Linux) ve lsof (macOS) çıktısını port → süreç kümesi eşlemesine çevirir; kümesi boş port doludur, sahibi bilinmez.
export function dinleyiciAyristir(platform, cikti) {
  const esleme = new Map();
  const ekle = (port, pid) => {
    if (!Number.isInteger(port) || port < 1 || port > EN_BUYUK_PORT) return;
    const kume = esleme.get(port) || new Set();
    if (Number.isInteger(pid) && pid > 0) kume.add(pid);
    esleme.set(port, kume);
  };
  let cariPid = 0;
  for (const satir of String(cikti || '').split('\n')) {
    if (platform === 'win32') {
      const eslesme = satir.trim().match(/^TCP\s+\S+:(\d+)\s+\S+\s+LISTENING\s+(\d+)$/);
      if (eslesme) ekle(Number(eslesme[1]), Number(eslesme[2]));
    } else if (platform === 'linux') {
      const s = satir.trim();
      if (!/^LISTEN\s/.test(s)) continue;
      const yerel = s.split(/\s+/)[3];
      const eslesme = yerel && yerel.match(/:(\d+)$/);
      if (eslesme) ekle(Number(eslesme[1]), Number((s.match(/pid=(\d+)/) || [])[1]));
    } else {
      const s = satir.trim();
      if (s.startsWith('p')) cariPid = Number(s.slice(1));
      else if (s.startsWith('n')) {
        const eslesme = s.match(/:(\d+)$/);
        if (eslesme) ekle(Number(eslesme[1]), cariPid);
      }
    }
  }
  return esleme;
}

// Harici komutu çalıştırır; yalnız kabul edilen çıkış kodları başarılı sayılır, diğerleri hataya dönüşür.
function calistir(komut, args, kabulEdilenCikislar = [0], zamanAsimiMs = 15000) {
  return new Promise((cozum, reddet) => {
    execFile(komut, args, { encoding: 'utf8', maxBuffer: KOMUT_CIKTI_SINIRI_BAYT, windowsHide: true, timeout: zamanAsimiMs }, (hata, cikti) => {
      if (!hata) cozum(cikti || '');
      else if (kabulEdilenCikislar.includes(hata.code)) cozum(cikti || '');
      else {
        const sarilmis = new Error('Komut çalıştırılamadı: ' + komut + ' (' + (hata.code || hata.message) + ')');
        sarilmis.kod = hata.code;
        reddet(sarilmis);
      }
    });
  });
}

// DevTools HTTP uç noktasını iki çevrim adresinde de yoklar: 127.0.0.1 doluysa Chrome [::1]'e düşebiliyor. Sağlıklı ilk adresi, hiçbiri sağlıklı değilse boş dize döner.
export function devtoolsSaglikli(port) {
  const dene = (host) => new Promise((cozum) => {
    const istek = http.get({ host, port, path: '/json/version', timeout: SAGLIK_ZAMAN_ASIMI_MS }, (yanit) => {
      yanit.resume();
      cozum(yanit.statusCode === 200 ? host : '');
    });
    istek.on('timeout', () => {
      istek.destroy();
      cozum('');
    });
    istek.on('error', () => cozum(''));
  });
  return Promise.all(DONGU_ADRESLERI.map(dene)).then((sonuclar) => sonuclar.find(Boolean) || '');
}

// Gerçek işletim sisteminde süreç, port ve yol sorgularını uygular; testler bunun yerine sahte bir ortam verir.
export function gercekOrtam(platform = process.platform) {
  const canli = async (pid) => {
    if (!Number.isInteger(pid) || pid <= 0) return false;
    try {
      process.kill(pid, 0);
    } catch (e) {
      return e.code === 'EPERM';
    }
    if (platform !== 'linux') return true;
    try {
      const ham = fs.readFileSync('/proc/' + pid + '/stat', 'utf8');
      return !ham.slice(ham.lastIndexOf(')') + 2).startsWith('Z');
    } catch (e) {
      return e.code !== 'ENOENT';
    }
  };

  const yol = async (pid) => {
    if (!Number.isInteger(pid) || pid <= 0) return '';
    if (platform === 'linux') {
      try {
        return fs.readlinkSync('/proc/' + pid + '/exe').replace(/ \(deleted\)$/, '');
      } catch {
        return '';
      }
    }
    if (platform === 'darwin') {
      const cikti = await calistir('lsof', ['-a', '-p', String(pid), '-d', 'txt', '-Fn'], [0, 1]).catch(() => '');
      const satir = cikti.split('\n').find((s) => s.startsWith('n/'));
      return satir ? satir.slice(1) : '';
    }
    const cikti = await calistir('powershell', ['-NoProfile', '-NonInteractive', '-Command', '[Console]::OutputEncoding = [Text.Encoding]::UTF8; (Get-Process -Id ' + pid + ' -ErrorAction SilentlyContinue).Path']).catch(() => '');
    return cikti.trim();
  };

  // Filtresiz netstat IPv6 dinleyicileri de listeler; `-p TCP` yalnız IPv4 gösterir ve [::1]'e düşen Chrome'u gizler.
  const dinleyiciler = async () => {
    if (platform === 'win32') return dinleyiciAyristir('win32', await calistir('netstat', ['-ano']));
    if (platform === 'linux') {
      for (const komut of SS_YOLLARI) {
        const cikti = await calistir(komut, ['-ltnp']).catch((e) => (e.kod === 'ENOENT' ? null : Promise.reject(e)));
        if (cikti !== null) return dinleyiciAyristir('linux', cikti);
      }
      throw new Error('`ss` komutu bulunamadı; Linux için iproute2 paketi gerekir');
    }
    return dinleyiciAyristir('darwin', await calistir('lsof', ['-nP', '-iTCP', '-sTCP:LISTEN', '-Fpn'], [0, 1]));
  };

  const baslat = (uygulama, args) => {
    const durum = { hata: null };
    let cocuk;
    try {
      cocuk = spawn(uygulama, args, { detached: true, stdio: 'ignore' });
    } catch (e) {
      throw new Error('Ayrılan Chrome başlatılamadı: ' + uygulama + ' (' + e.code + ')');
    }
    cocuk.on('error', (e) => {
      durum.hata = e;
    });
    cocuk.unref();
    return { pid: cocuk.pid, ciktiMi: () => durum.hata !== null || cocuk.exitCode !== null || cocuk.signalCode !== null };
  };

  const sinyal = (pid, ad) => {
    try {
      process.kill(-pid, ad);
      return true;
    } catch {
      try {
        process.kill(pid, ad);
        return true;
      } catch {
        return false;
      }
    }
  };

  const sonlandir = async (pid) => {
    if (platform === 'win32') {
      await calistir('taskkill', ['/PID', String(pid)], [0, 128]).catch(() => '');
    } else {
      sinyal(pid, 'SIGTERM');
    }
    if (!(await kapanmaBekle(canli, pid, KAPATMA_SURE_MS))) {
      if (platform === 'win32') await calistir('taskkill', ['/PID', String(pid), '/T', '/F'], [0, 128]).catch(() => '');
      else sinyal(pid, 'SIGKILL');
    }
    if (!(await kapanmaBekle(canli, pid, KAPATMA_ZORLA_SURE_MS))) throw new Error('Süreç kapatılamadı: PID ' + pid);
  };

  return { platform, canli, yol, dinleyiciler, saglikli: devtoolsSaglikli, baslat, sonlandir, uyu };
}

async function kapanmaBekle(canli, pid, sure) {
  const bitis = Date.now() + sure;
  while (Date.now() < bitis) {
    if (!(await canli(pid))) return true;
    await uyu(BEKLEME_ADIM_MS);
  }
  return !(await canli(pid));
}

// Kaydın dışa verilen görünümü; `host`, DevTools'un sağlıklı olduğu çevrim adresidir (eski kayıtlarda boş).
function gorunum(kayit, host = kayit.host || '') {
  return { pid: kayit.pid, port: kayit.port, host, mod: kayit.mod, profil: kayit.profil || '', sahipler: [...(kayit.sahipler || [])] };
}

// Denetçi: ayrılan Chrome'u kendi profiliyle başlatır, çalışan örneği bulur, kiralar ve yalnız kendi başlattığı örnekleri kapatır.
export function tarayiciOlustur({ config, kayitYolu, ortam, kilitBeklemeMs = KILIT_BEKLEME_MS, kilitSuresiMs = KILIT_ZAMAN_ASIMI_MS }) {
  const kayitlariOku = () => jsonOku(kayitYolu);
  const kayitlariYaz = (liste) => jsonYaz(kayitYolu, liste);
  const kayitEkle = (kayit) => {
    const liste = kayitlariOku();
    liste.push(kayit);
    kayitlariYaz(liste);
    return kayit;
  };
  const kiraEkle = (kayit, sahip) => {
    if (!sahip) return kayit;
    kayit.sahipler = kayit.sahipler || [];
    if (kayit.sahipler.includes(sahip)) return kayit;
    kayit.sahipler.push(sahip);
    kayitlariYaz(kayitlariOku().map((k) => (k.pid === kayit.pid ? kayit : k)));
    return kayit;
  };
  // Eski sarmalayıcı sabit `chrome-devtools` adını kiralıyordu ve çıkışta bırakmıyordu; bu kayıt bayattır.
  // Yeni sahipler `ajan-pid` biçimindedir: süreç ölmüşse kira budanır, sağsa korunur; PIDsiz eski adlar dokunulmaz.
  const ESKI_KIRA_SAHIBI = 'chrome-devtools';
  const sahipPid = (sahip) => {
    const eslesme = /^(.*)-(\d+)$/.exec(sahip);
    return eslesme ? Number(eslesme[2]) : null;
  };
  const sahipleriBudala = async (kayit) => {
    const mevcut = kayit.sahipler || [];
    const kalan = [];
    for (const sahip of mevcut) {
      if (sahip === ESKI_KIRA_SAHIBI) continue;
      const pid = sahipPid(sahip);
      if (pid !== null && !(await ortam.canli(pid))) continue;
      kalan.push(sahip);
    }
    if (kalan.length === mevcut.length) return false;
    kayit.sahipler = kalan;
    return true;
  };
  // Kilit dosyasını okur; bozuksa ya da okunamıyorsa null döner.
  const kilidiOku = (yol) => {
    try {
      const kayit = JSON.parse(fs.readFileSync(yol, 'utf8'));
      return Number.isInteger(kayit.pid) && Number.isFinite(kayit.zaman) ? kayit : null;
    } catch {
      return null;
    }
  };
  // Kilidi yalnız belirteci eşleşiyorsa siler: başka denetçinin arada aldığı taze kilit dokunulmaz, dosya yoksa hata vermez.
  const kilidiBirak = (yol, belirtec) => {
    const kilit = kilidiOku(yol);
    if (!kilit || kilit.belirtec !== belirtec) return;
    const tekrar = kilidiOku(yol);
    if (tekrar && tekrar.belirtec === belirtec && tekrar.zaman === kilit.zaman) fs.rmSync(yol, { force: true });
  };
  // İki denetçi aynı anda ilk örneği açmasın: kayıt dosyasının yanında yalnız özel oluşturma (`wx`) ile alınan, belirteçli kilit; sahibi ölmüş ya da zaman aşımına uğramış kilit yenilenir, okunamayan kilit kısa süre bekletilip düzelmezse kaldırılır.
  const kilitDolastir = async (calistir) => {
    const yol = kayitYolu + '.kilit';
    const bitis = Date.now() + kilitBeklemeMs;
    const belirtec = randomUUID();
    let okunamayan = 0;
    for (;;) {
      try {
        fs.writeFileSync(yol, JSON.stringify({ pid: process.pid, zaman: Date.now(), belirtec }), { flag: 'wx' });
        break;
      } catch (e) {
        if (e.code !== 'EEXIST') throw e;
        const sahibi = kilidiOku(yol);
        if (!sahibi) {
          if (fs.existsSync(yol) && ++okunamayan >= KILIT_OKUMA_DENEMESI) {
            let ham1 = '';
            try { ham1 = fs.readFileSync(yol, 'utf8'); } catch { /* yoksa silme gerekmez */ }
            await ortam.uyu(BEKLEME_ADIM_MS);
            let ham2 = null;
            try { ham2 = fs.readFileSync(yol, 'utf8'); } catch { ham2 = null; }
            if (ham1 && ham2 === ham1) fs.rmSync(yol, { force: true });
            else okunamayan = 0;
          } else await ortam.uyu(BEKLEME_ADIM_MS);
          continue;
        }
        okunamayan = 0;
        if (Date.now() - sahibi.zaman < kilitSuresiMs && (await ortam.canli(sahibi.pid))) {
          if (Date.now() >= bitis) throw new Error('Tarayıcı açma kiliti bırakılmadı: PID ' + sahibi.pid);
          await ortam.uyu(BEKLEME_ADIM_MS);
          continue;
        }
        kilidiBirak(yol, sahibi.belirtec);
      }
    }
    const nabiz = setInterval(() => {
      try {
        const simdiki = kilidiOku(yol);
        if (simdiki && simdiki.belirtec === belirtec) {
          fs.writeFileSync(yol, JSON.stringify({ pid: process.pid, zaman: Date.now(), belirtec }));
        }
      } catch { /* sonraki turda yeniden denenir */ }
    }, Math.max(50, Math.floor(kilitSuresiMs / 3)));
    if (typeof nabiz.unref === 'function') nabiz.unref();
    try {
      return await calistir();
    } finally {
      clearInterval(nabiz);
      kilidiBirak(yol, belirtec);
    }
  };
  const ayniUygulama = async (pid) => {
    if (!(await ortam.canli(pid))) return false;
    return yolEsit(await ortam.yol(pid), config.uygulama, ortam.platform);
  };
  const yasakUygulamaMi = async (pid) => (config.yasakUygulama ? yolEsit(await ortam.yol(pid), config.yasakUygulama, ortam.platform) : false);
  // Paylaşılan aramada ayrı örnekler, ayrı aramada başka profiller elenir; kalan kayıt canlı ve sağlıklıysa kaydı ve sağlıklı adresi döner.
  const kullanilabilirKayit = async (kayit, ayri, profil) => {
    if (ayri ? kayit.mod !== MOD_AYRI || kayit.profil !== profil : kayit.mod === MOD_AYRI) return null;
    if (!(await ortam.canli(kayit.pid))) return null;
    const host = await ortam.saglikli(kayit.port);
    return host ? { kayit, host } : null;
  };

  async function baslat(port, profil) {
    const args = hataAyiklamaBayraklari(port);
    if (profil) {
      fs.mkdirSync(profil, { recursive: true });
      args.push('--user-data-dir=' + profil);
    }
    const surec = ortam.baslat(config.uygulama, args);
    // Ön kayıt: wrapper sağlık kontrolünde ölürse bile süreç kayıtsız/sahipsiz kalmaz.
    const onKayit = { pid: surec.pid, port, host: '', mod: profil ? MOD_AYRI : MOD_PAYLASILAN, profil, basladi: new Date().toISOString(), sahipler: [] };
    try { kayitEkle(onKayit); } catch { /* kayıt yazılamazsa açılış yine de sürer; durum() canlı kaydı ayrıca bulur */ }
    const kaydiDusur = () => { try { kayitlariYaz(kayitlariOku().filter((k) => k.pid !== surec.pid)); } catch { /* yoksay */ } };
    for (let gecen = 0; gecen < ACILIS_SURE_MS; gecen += ACILIS_ADIM_MS) {
      await ortam.uyu(ACILIS_ADIM_MS);
      const host = await ortam.saglikli(port);
      if (host) {
        onKayit.host = host;
        kayitlariYaz(kayitlariOku().map((k) => (k.pid === surec.pid ? onKayit : k)));
        return onKayit;
      }
      if (surec.ciktiMi()) {
        kaydiDusur();
        throw new Error('Ayrılan Chrome bu profille uzaktan hata ayıklama kapalı olarak zaten açık; ' + port + ' portu açılamadı. Örneği kapatıp yeniden deneyin ya da --ayri kullanın.');
      }
    }
    kaydiDusur();
    await ortam.sonlandir(surec.pid);
    throw new Error('Tarayıcı ' + port + ' portunda hazır olmadı');
  }

  return {
    async ac({ ayri = false, sahip = '', port = 0 } = {}) {
      const kiraSahibi = sahipTemizle(sahip);
      const profilAdi = kiraSahibi || VARSAYILAN_PROFIL_ADI;
      const profil = ayri ? path.join(config.profilKok, profilAdi) : '';
      // Açıkça port istendiğinde kayıtlı örnek devralınmaz: istek o port için yerine getirilir ya da reddedilir.
      const kayittanAl = async () => {
        for (const kayit of port ? [] : kayitlariOku()) {
          const uygun = await kullanilabilirKayit(kayit, ayri, profil);
          if (uygun && (ayri || (await ayniUygulama(uygun.kayit.pid)))) return gorunum(kiraEkle(uygun.kayit, kiraSahibi), uygun.host);
        }
        return null;
      };
      // Kira ve açılış aynı kilidin altında: eşzamanlı ajanlar aynı kaydı ezip kira kaybetmez.
      return kilitDolastir(async () => {
        const liste = kayitlariOku();
        let budandi = false;
        for (const kayit of liste) if (await sahipleriBudala(kayit)) budandi = true;
        if (budandi) kayitlariYaz(liste);
        const bulunan = await kayittanAl();
        if (bulunan) return bulunan;
        const dinleyici = await ortam.dinleyiciler();
        if (!ayri) {
          const alt = port || config.chromePortlari.alt;
          const ust = port || config.chromePortlari.ust;
          for (let p = alt; p <= ust; p++) {
            for (const pid of dinleyici.get(p) || []) {
              if (!(await ayniUygulama(pid))) continue;
              const host = await ortam.saglikli(p);
              if (!host) continue;
              const kayit = kayitEkle({ pid, port: p, host, mod: MOD_ELLE, profil: '', basladi: new Date().toISOString(), sahipler: [] });
              return gorunum(kiraEkle(kayit, kiraSahibi), host);
            }
          }
        }
        let hedef = port;
        for (let p = config.chromePortlari.alt; !hedef && p <= config.chromePortlari.ust; p++) if (!dinleyici.has(p)) hedef = p;
        if (!hedef) throw new Error('Port aralığı dolu: ' + config.chromePortlari.alt + '-' + config.chromePortlari.ust);
        if (dinleyici.has(hedef)) {
          const islemler = [...dinleyici.get(hedef)];
          const kisisel = (await Promise.all(islemler.map(yasakUygulamaMi))).some(Boolean);
          throw new Error('Port ' + hedef + ' ' + (kisisel ? 'kişisel Chrome\'a ait; dokunulmadı.' : 'alan dışı bir işleme ait: PID ' + (islemler.join(', ') || 'bilinmiyor') + '. Dokunulmadı.'));
        }
        return gorunum(kiraEkle(await baslat(hedef, profil), kiraSahibi));
      });
    },

    async kapat({ pid, sahip = '' }) {
      if (pid === process.pid) throw new Error('Kapatma reddedildi: PID ' + pid + ' bu aracın kendi sürecidir');
      const kiraSahibi = sahipTemizle(sahip);
      return kilitDolastir(async () => {
        const liste = kayitlariOku();
        const kayit = liste.find((k) => k.pid === pid);
        if (!kayit) throw new Error('Alan dışı PID reddedildi: ' + pid + '. Yalnız bu aracın kaydettiği örnekler kapatılabilir.');
        await sahipleriBudala(kayit);
        if (!(await ortam.canli(pid))) {
          kayitlariYaz(liste.filter((k) => k !== kayit));
          return { kapatildi: pid, zatenKapali: true };
        }
        if (!(await ayniUygulama(pid))) throw new Error('PID ' + pid + ' artık ayrılan Chrome\'a ait değil; dokunulmadı.');
        const digerKiracilar = (kayit.sahipler || []).filter((s) => s !== kiraSahibi);
        // Elle açılmış örnek kullanıcınındır: hiçbir zaman kapatılmaz, sahip belirtilirse yalnız kira bırakılır.
        if (kayit.mod === MOD_ELLE && !kiraSahibi) throw new Error('Elle açılmış örnek kapatılmaz: PID ' + pid + '. Kira bırakmak için --sahib ver.');
        // Başka kiracı varken sahipsiz kapatma reddedilir: bir ajan diğerinin tarayıcısını düşüremez.
        if (!kiraSahibi && digerKiracilar.length) throw new Error('Başka kiracılar var; kapatmak için --sahib ver: ' + digerKiracilar.join(', '));
        if (kiraSahibi && (digerKiracilar.length || kayit.mod === MOD_ELLE)) {
          kayit.sahipler = digerKiracilar;
          kayitlariYaz(liste);
          return { kiraBirakildi: pid, kalanKiraci: digerKiracilar.length };
        }
        await ortam.sonlandir(pid);
        kayitlariYaz(kayitlariOku().filter((k) => k.pid !== pid));
        return { kapatildi: pid };
      });
    },

    // Oturum kapanırken yalnız kira bırakılır; tarayıcı açık kalır, başka kiracılara dokunulmaz.
    async kiraBirak({ pid, sahip = '' } = {}) {
      const kiraSahibi = sahipTemizle(sahip);
      if (!Number.isInteger(pid) || pid < 1 || !kiraSahibi) return { kiraBirakildi: false };
      return kilitDolastir(async () => {
        const liste = kayitlariOku();
        const kayit = liste.find((k) => k.pid === pid);
        if (!kayit) return { kiraBirakildi: false };
        const once = (kayit.sahipler || []).length;
        kayit.sahipler = (kayit.sahipler || []).filter((s) => s !== kiraSahibi);
        if (kayit.sahipler.length !== once) kayitlariYaz(liste);
        return { kiraBirakildi: kayit.sahipler.length !== once, kalanKiraci: kayit.sahipler.length, pid };
      });
    },

    // Ölü sürece kalan kayıtları budar ve sağ kalan örnekleri raporlar.
    async durum() {
      return kilitDolastir(async () => this._durumKilissiz());
    },

    async _durumKilissiz() {
      const liste = kayitlariOku();
      let kiraBudandi = false;
      for (const kayit of liste) if (await sahipleriBudala(kayit)) kiraBudandi = true;
      const canlilar = [];
      const budanan = [];
      for (const kayit of liste) (await ortam.canli(kayit.pid) ? canlilar : budanan).push(kayit);
      if (budanan.length || kiraBudandi) kayitlariYaz(canlilar);
      const sonuc = [];
      for (const kayit of canlilar) sonuc.push({ ...gorunum(kayit), devtools: Boolean(await ortam.saglikli(kayit.port)) });
      return sonuc;
    }
  };
}
