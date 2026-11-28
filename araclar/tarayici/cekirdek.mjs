import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

export const KOMUTLAR = Object.freeze(['ac', 'kapat', 'durum']);
export const MOD_PAYLASILAN = 'paylasilan';
export const MOD_AYRI = 'ayri';
export const MOD_ELLE = 'elle';
export const EN_BUYUK_PORT = 65535;
export const VARSAYILAN_PORT_ARALIGI = Object.freeze({ alt: 9222, ust: 9240 });
export const VARSAYILAN_CHROME_DEVTOOLS_SURUM = '1.14.0';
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

const KULLANIM = 'ac [--ayri] [--sahib kimlik] [--port N] | kapat --pid N [--sahib kimlik] | durum';

const uyu = (ms) => new Promise((cozum) => setTimeout(cozum, ms));
const dize = (deger) => (typeof deger === 'string' ? deger.trim() : '');

function tamSayi(deger, ad, alt, ust) {
  const sayi = Number(deger);
  if (deger === '' || !Number.isInteger(sayi) || sayi < alt || sayi > ust) throw new Error(ad + ' geçersiz: ' + deger);
  return sayi;
}

// Komut satırını çözer; bilinmeyen ya da eksik seçenekler açıklayıcı hatayla reddedilir.
export function argumanlariCoz(ham) {
  const ayar = { komut: ham[0] || '', ayri: false, sahip: '', port: 0, pid: null };
  for (let i = 1; i < ham.length; i++) {
    const arg = ham[i];
    if (arg === '--ayri') {
      ayar.ayri = true;
      continue;
    }
    const esitlik = arg.indexOf('=');
    const ad = arg.startsWith('--') ? arg.slice(2, esitlik < 0 ? undefined : esitlik) : '';
    if (!['sahib', 'port', 'pid'].includes(ad)) throw new Error('Bilinmeyen seçenek: ' + arg + '. Kullanım: ' + KULLANIM);
    const metin = esitlik < 0 ? ham[i + 1] : arg.slice(esitlik + 1);
    if (esitlik < 0) i++;
    if (metin === undefined || metin === '' || metin.startsWith('--')) throw new Error('--' + ad + ' için değer gerekli. Kullanım: ' + KULLANIM);
    if (ad === 'sahib') {
      if (!SAHIP_DESENI.test(metin)) throw new Error('Geçersiz --sahib değeri (1–64 karakter: harf, rakam, tire, nokta): ' + metin);
      ayar.sahip = metin;
    } else if (ad === 'port') {
      ayar.port = tamSayi(metin, '--port', 0, EN_BUYUK_PORT);
    } else {
      ayar.pid = tamSayi(metin, '--pid', 1, Number.MAX_SAFE_INTEGER);
    }
  }
  if (!KOMUTLAR.includes(ayar.komut)) throw new Error('Komut geçersiz: ' + (ayar.komut || '(boş)') + '. Kullanım: ' + KULLANIM);
  if (ayar.komut === 'kapat' && ayar.pid === null) throw new Error('kapat için --pid gerekli. Kullanım: ' + KULLANIM);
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

// ~/.agents/tarayici.json içeriğini doğrular; eksik alanlara varsayılan değer verir.
export function configDogrula(ham, { kok = os.homedir(), mutlak = path.isAbsolute, platform = process.platform } = {}) {
  if (!ham || typeof ham !== 'object' || Array.isArray(ham)) throw new Error('Tarayıcı config bir nesne olmalı');
  const uygulama = dize(ham.uygulama);
  if (!uygulama || !mutlak(uygulama)) throw new Error('Config `uygulama` mutlak yol olmalı: ' + String(ham.uygulama));
  const yasakUygulama = dize(ham.yasakUygulama);
  if (yasakUygulama && !mutlak(yasakUygulama)) throw new Error('Config `yasakUygulama` mutlak yol olmalı: ' + yasakUygulama);
  if (yasakUygulama && yolEsit(uygulama, yasakUygulama, platform)) throw new Error('Config `uygulama` ile `yasakUygulama` aynı dosya olamaz: ' + uygulama);
  const hamAralik = ham.portAraligi === undefined ? VARSAYILAN_PORT_ARALIGI : ham.portAraligi;
  if (!hamAralik || typeof hamAralik !== 'object') throw new Error('Config `portAraligi` nesne olmalı: { "alt": 9222, "ust": 9240 }');
  const alt = tamSayi(hamAralik.alt, 'portAraligi.alt', 1, EN_BUYUK_PORT);
  const ust = tamSayi(hamAralik.ust, 'portAraligi.ust', 1, EN_BUYUK_PORT);
  if (alt > ust) throw new Error('Config port aralığı geçersiz: ' + alt + '-' + ust);
  const hamSurum = dize(ham.chromeDevtoolsSurum) || VARSAYILAN_CHROME_DEVTOOLS_SURUM;
  if (!SURUM_DESENI.test(hamSurum)) throw new Error('Config `chromeDevtoolsSurum` geçersiz: ' + hamSurum);
  const chromeDevtoolsYolu = dize(ham.chromeDevtoolsYolu);
  if (chromeDevtoolsYolu && !mutlak(chromeDevtoolsYolu)) throw new Error('Config `chromeDevtoolsYolu` mutlak yol olmalı: ' + chromeDevtoolsYolu);
  const hamEk = ham.ekArgumanlar === undefined ? [] : ham.ekArgumanlar;
  if (!Array.isArray(hamEk) || hamEk.some((a) => typeof a !== 'string' || !a.trim())) throw new Error('Config `ekArgumanlar` boş olmayan dizgilerden oluşan dizi olmalı');
  return {
    uygulama,
    yasakUygulama,
    portAraligi: { alt, ust },
    profilKok: dize(ham.profilKok) || path.join(kok, 'tarayici-profiller'),
    chromeDevtoolsSurum: hamSurum,
    chromeDevtoolsYolu,
    slim: ham.slim === true,
    headless: ham.headless === true,
    ekArgumanlar: [...hamEk]
  };
}

// Config dosyasını okur; eksik dosya ve bozuk JSON açıklayıcı hatayla bildirilir.
export function configDosyadanOku(kok) {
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
  return configDogrula(ayar, { kok });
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
    return Array.isArray(ayrilmis) ? ayrilmis : [ayrilmis];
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
function calistir(komut, args, kabulEdilenCikislar = [0]) {
  return new Promise((cozum, reddet) => {
    execFile(komut, args, { encoding: 'utf8', maxBuffer: KOMUT_CIKTI_SINIRI_BAYT, windowsHide: true }, (hata, cikti) => {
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

// 127.0.0.1 üzerindeki DevTools HTTP uç noktasının yanıt verip vermediğini ölçer.
export function devtoolsSaglikli(port) {
  return new Promise((cozum) => {
    const istek = http.get({ host: '127.0.0.1', port, path: '/json/version', timeout: SAGLIK_ZAMAN_ASIMI_MS }, (yanit) => {
      yanit.resume();
      cozum(yanit.statusCode === 200);
    });
    istek.on('timeout', () => {
      istek.destroy();
      cozum(false);
    });
    istek.on('error', () => cozum(false));
  });
}

// Gerçek işletim sisteminde süreç, port ve yol sorgularını uygular; testler bunun yerine sahte bir ortam verir.
export function gercekOrtam(platform = process.platform) {
  const canli = async (pid) => {
    try {
      process.kill(pid, 0);
    } catch (e) {
      return e.code === 'EPERM';
    }
    if (platform !== 'linux') return true;
    try {
      const ham = fs.readFileSync('/proc/' + pid + '/stat', 'utf8');
      return !ham.slice(ham.lastIndexOf(')') + 2).startsWith('Z');
    } catch {
      return true;
    }
  };

  const yol = async (pid) => {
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

  const dinleyiciler = async () => {
    if (platform === 'win32') return dinleyiciAyristir('win32', await calistir('netstat', ['-ano', '-p', 'TCP']));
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

function gorunum(kayit) {
  return { pid: kayit.pid, port: kayit.port, mod: kayit.mod, profil: kayit.profil || '', sahipler: [...(kayit.sahipler || [])] };
}

// Denetçi: ayrılan Chrome'u kendi profiliyle başlatır, çalışan örneği bulur, kiralar ve yalnız kendi kaydettiği örnekleri kapatır.
export function tarayiciOlustur({ config, kayitYolu, ortam }) {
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
  const ayniUygulama = async (pid) => {
    if (!(await ortam.canli(pid))) return false;
    return yolEsit(await ortam.yol(pid), config.uygulama, ortam.platform);
  };
  const yasakUygulamaMi = async (pid) => (config.yasakUygulama ? yolEsit(await ortam.yol(pid), config.yasakUygulama, ortam.platform) : false);
  // Paylaşılan aramada ayrı örnekler, ayrı aramada başka profiller elenir; kalan kayıt canlı ve sağlıklıysa döner.
  const kullanilabilirKayit = async (kayit, ayri, profil) => {
    if (ayri ? kayit.mod !== MOD_AYRI || kayit.profil !== profil : kayit.mod === MOD_AYRI) return null;
    return (await ortam.canli(kayit.pid)) && (await ortam.saglikli(kayit.port)) ? kayit : null;
  };

  async function baslat(port, profil) {
    const args = ['--remote-debugging-port=' + port];
    if (profil) {
      fs.mkdirSync(profil, { recursive: true });
      args.push('--user-data-dir=' + profil);
    }
    const surec = ortam.baslat(config.uygulama, args);
    for (let gecen = 0; gecen < ACILIS_SURE_MS; gecen += ACILIS_ADIM_MS) {
      await ortam.uyu(ACILIS_ADIM_MS);
      if (await ortam.saglikli(port)) {
        return kayitEkle({ pid: surec.pid, port, mod: profil ? MOD_AYRI : MOD_PAYLASILAN, profil, basladi: new Date().toISOString(), sahipler: [] });
      }
      if (surec.ciktiMi()) {
        throw new Error('Ayrılan Chrome bu profille uzaktan hata ayıklama kapalı olarak zaten açık; ' + port + ' portu açılamadı. Örneği kapatıp yeniden deneyin ya da --ayri kullanın.');
      }
    }
    await ortam.sonlandir(surec.pid);
    throw new Error('Tarayıcı ' + port + ' portunda hazır olmadı');
  }

  return {
    async ac({ ayri = false, sahip = '', port = 0 } = {}) {
      const profil = ayri ? path.join(config.profilKok, sahip || VARSAYILAN_PROFIL_ADI) : '';
      // Açıkça port istendiğinde kayıtlı örnek devralınmaz: istek o port için yerine getirilir ya da reddedilir.
      for (const kayit of port ? [] : kayitlariOku()) {
        const uygun = await kullanilabilirKayit(kayit, ayri, profil);
        if (uygun && (ayri || (await ayniUygulama(uygun.pid)))) return gorunum(kiraEkle(uygun, sahip));
      }
      const dinleyici = await ortam.dinleyiciler();
      if (!ayri) {
        const alt = port || config.portAraligi.alt;
        const ust = port || config.portAraligi.ust;
        for (let p = alt; p <= ust; p++) {
          for (const pid of dinleyici.get(p) || []) {
            if ((await ayniUygulama(pid)) && (await ortam.saglikli(p))) {
              const kayit = kayitEkle({ pid, port: p, mod: MOD_ELLE, profil: '', basladi: new Date().toISOString(), sahipler: [] });
              return gorunum(kiraEkle(kayit, sahip));
            }
          }
        }
      }
      let hedef = port;
      for (let p = config.portAraligi.alt; !hedef && p <= config.portAraligi.ust; p++) if (!dinleyici.has(p)) hedef = p;
      if (!hedef) throw new Error('Port aralığı dolu: ' + config.portAraligi.alt + '-' + config.portAraligi.ust);
      if (dinleyici.has(hedef)) {
        const islemler = [...dinleyici.get(hedef)];
        const kisisel = (await Promise.all(islemler.map(yasakUygulamaMi))).some(Boolean);
        throw new Error('Port ' + hedef + ' ' + (kisisel ? 'kişisel Chrome\'a ait; dokunulmadı.' : 'alan dışı bir işleme ait: PID ' + (islemler.join(', ') || 'bilinmiyor') + '. Dokunulmadı.'));
      }
      return gorunum(kiraEkle(await baslat(hedef, profil), sahip));
    },

    async kapat({ pid, sahip = '' }) {
      if (pid === process.pid) throw new Error('Kapatma reddedildi: PID ' + pid + ' bu aracın kendi sürecidir');
      const liste = kayitlariOku();
      const kayit = liste.find((k) => k.pid === pid);
      if (!kayit) throw new Error('Alan dışı PID reddedildi: ' + pid + '. Yalnız bu aracın kaydettiği örnekler kapatılabilir.');
      if (!(await ortam.canli(pid))) {
        kayitlariYaz(liste.filter((k) => k !== kayit));
        return { kapatildi: pid, zatenKapali: true };
      }
      if (!(await ayniUygulama(pid))) throw new Error('PID ' + pid + ' artık ayrılan Chrome\'a ait değil; dokunulmadı.');
      const digerKiracilar = (kayit.sahipler || []).filter((s) => s !== sahip);
      if (sahip && digerKiracilar.length) {
        kayit.sahipler = digerKiracilar;
        kayitlariYaz(liste);
        return { kiraBirakildi: pid, kalanKiraci: digerKiracilar.length };
      }
      await ortam.sonlandir(pid);
      kayitlariYaz(kayitlariOku().filter((k) => k.pid !== pid));
      return { kapatildi: pid };
    },

    // Ölü sürece kalan kayıtları budar ve sağ kalan örnekleri raporlar.
    async durum() {
      const liste = kayitlariOku();
      const canlilar = [];
      const budanan = [];
      for (const kayit of liste) (await ortam.canli(kayit.pid) ? canlilar : budanan).push(kayit);
      if (budanan.length) kayitlariYaz(canlilar);
      const sonuc = [];
      for (const kayit of canlilar) sonuc.push({ ...gorunum(kayit), devtools: await ortam.saglikli(kayit.port) });
      return sonuc;
    }
  };
}
