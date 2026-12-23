import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VARSAYILAN_CHROME_DEVTOOLS_SURUM, configDogrula, configDosyadanOku, hataAyiklamaBayraklari, kullaniciKisayolTanimi, kisayolBetigi, kisayolSil, kisayolTanimi, kisayolYaz, kuruluDevtoolsSurumu, npmGenelDizinleri, powershellDizesi } from '../tarayici/cekirdek.mjs';

const BAYRAKLAR = ['--remote-debugging-port=9222', '--remote-debugging-address=127.0.0.1'];

function geciciDizin(t, onek) {
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), onek));
  t.after(() => fs.rmSync(kok, { recursive: true, force: true }));
  return kok;
}

function config(kok, ek = {}) {
  return configDogrula({ uygulama: path.join(kok, 'chrome-win64', 'chrome.exe'), ...ek }, { kok });
}

function powershellVarMi() {
  return new Promise((cozum) => {
    const surec = spawn('powershell', ['-NoProfile', '-NonInteractive', '-Command', 'exit 0'], { stdio: 'ignore', windowsHide: true });
    surec.once('error', () => cozum(false));
    surec.once('exit', () => cozum(true));
  });
}

function kos(argumanlar, kok, betik = fileURLToPath(new URL('../tarayici/tarayici.mjs', import.meta.url))) {
  return new Promise((cozum, reddet) => {
    execFile(process.execPath, [betik, ...argumanlar], { env: { ...process.env, TARAYICI_KOK: kok }, windowsHide: true, encoding: 'utf8' }, (hata, cikti, hataCikti) => {
      if (hata) {
        hata.hataCikti = hataCikti;
        reddet(hata);
      } else cozum(cikti);
    });
  });
}

test('hataAyiklamaBayraklari: kısayol bayrakları denetçinin başlatma bayraklarıyla aynı kaynaktan gelir', () => {
  assert.deepEqual(hataAyiklamaBayraklari(9222), BAYRAKLAR);
});

test('kisayolTanimi: Başlat menüsü yolunu, hedefi ve bayrakları üretir; hiçbir dosya yazmaz', (t) => {
  const kok = geciciDizin(t, 'kisayol-tanim-');
  const appdata = geciciDizin(t, 'kisayol-appdata-');
  const once = [...fs.readdirSync(kok)];
  const tanim = kisayolTanimi(config(kok), { appdata });
  assert.equal(tanim.hedefYolu, path.join(appdata, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Test Chrome (ajanlar için).lnk'));
  assert.equal(tanim.hedef, path.join(kok, 'chrome-win64', 'chrome.exe'));
  assert.deepEqual(tanim.argumanlar, BAYRAKLAR);
  assert.ok(tanim.aciklama.length > 0, 'kısayol açıklaması boş olmamalı');
  assert.deepEqual([...fs.readdirSync(kok)], once);
});

test('kisayolTanimi: masaüstü yeri evin Desktop dizinine gider', (t) => {
  const kok = geciciDizin(t, 'kisayol-masa-');
  const tanim = kisayolTanimi(config(kok), { yer: 'masaustu', ev: kok });
  assert.equal(tanim.hedefYolu, path.join(kok, 'Desktop', 'Test Chrome (ajanlar için).lnk'));
});

test('kisayolTanimi: açık port bayrağa yazılır, yoksa aralığın alt sınırı alınır', (t) => {
  const kok = geciciDizin(t, 'kisayol-port-');
  assert.deepEqual(kisayolTanimi(config(kok), { port: 9300 }).argumanlar, ['--remote-debugging-port=9300', '--remote-debugging-address=127.0.0.1']);
  assert.deepEqual(kisayolTanimi(config(kok), { port: 0 }).argumanlar, BAYRAKLAR);
});

test('kisayolTanimi: geçersiz yer ve port reddedilir', (t) => {
  const kok = geciciDizin(t, 'kisayol-hata-');
  assert.throws(() => kisayolTanimi(config(kok), { yer: 'gorecel' }), /Kısayol yeri geçersiz/);
  assert.throws(() => kisayolTanimi(config(kok), { port: 70000 }), /geçersiz/);
  assert.throws(() => kisayolTanimi(config(kok), { port: 'x' }), /geçersiz/);
});

test('kullaniciKisayolTanimi: kullanıcının Chrome kısayolunu port bayraklarıyla üretir', (t) => {
  const kok = geciciDizin(t, 'kisayol-kullanici-');
  const appdata = geciciDizin(t, 'kisayol-kullanici-appdata-');
  const tanim = kullaniciKisayolTanimi(config(kok), { appdata });
  assert.equal(tanim.hedefYolu, path.join(appdata, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Chrome Test p9222.lnk'));
  assert.equal(tanim.hedef, path.join(kok, 'chrome-win64', 'chrome.exe'));
  assert.deepEqual(tanim.argumanlar, BAYRAKLAR);
  assert.ok(tanim.aciklama.length > 0, 'kısayol açıklaması boş olmamalı');
});

test('kullaniciKisayolTanimi: kısayol adı portu taşır', (t) => {
  const kok = geciciDizin(t, 'kisayol-portad-');
  const appdata = geciciDizin(t, 'kisayol-portad-appdata-');
  assert.ok(kullaniciKisayolTanimi(config(kok), { port: 9300, appdata }).hedefYolu.endsWith('Chrome Test p9300.lnk'));
});

test('kisayolTanimi: geçersiz kısayol adı reddedilir', (t) => {
  const kok = geciciDizin(t, 'kisayol-ad-');
  for (const ad of ['', '.lnk', '../Chrome.lnk', 'Chrome.txt', 'Chrome.lnk/']) {
    assert.throws(() => kisayolTanimi(config(kok), { ad }), /Kısayol adı geçersiz/);
  }
});

test('powershellDizesi: ASCII dışı karakterleri [char] ile kurar, tek tırnağı katlar', () => {
  assert.equal(powershellDizesi('abc'), "'abc'");
  assert.equal(powershellDizesi("it's"), "'it''s'");
  assert.equal(powershellDizesi(''), "''");
  assert.equal(powershellDizesi('ç'), '[char]0x00E7');
  assert.equal(powershellDizesi('ığ'), '[char]0x0131 + [char]0x011F');
  assert.equal(powershellDizesi('ıx'), "[char]0x0131 + 'x'");
  assert.equal(powershellDizesi('xı'), "'x' + [char]0x0131");
  assert.equal(powershellDizesi('𝛑'), '[char]0xD835 + [char]0xDED1');
});

test('kisayolBetigi: betik salt ASCII kalır, hedef ve bayraklar yerindedir', (t) => {
  const kok = geciciDizin(t, 'kisayol-betik-');
  const tanim = kisayolTanimi(config(kok), { appdata: kok });
  const betik = kisayolBetigi(tanim);
  assert.ok([...betik].every((karakter) => karakter.codePointAt(0) < 128), 'betikte ASCII dışı karakter var');
  assert.ok(betik.includes('[char]0x'), 'Türkçe karakterler [char] ile kurulmalı');
  assert.ok(betik.includes('WScript.Shell'));
  assert.ok(betik.includes('TargetPath = ' + powershellDizesi(tanim.hedef)));
  assert.ok(betik.includes("'--remote-debugging-port=9222 --remote-debugging-address=127.0.0.1'"));
});

test('npmGenelDizinleri: Windows\'ta APPDATA kökü ilk adaydır', () => {
  const dizinler = npmGenelDizinleri({ env: { APPDATA: 'C:\\roaming' }, platform: 'win32', varMi: () => false });
  assert.equal(dizinler[0], path.join('C:\\roaming', 'npm', 'node_modules'));
  assert.equal(dizinler[1], path.join(path.dirname(process.execPath), 'node_modules'));
});

test('kuruluDevtoolsSurumu: paket bildiriminden sürüm okur, çözülemezse boş döner', (t) => {
  const kok = geciciDizin(t, 'kisayol-surum-');
  const kurulu = path.join(kok, 'chrome-devtools-mcp');
  fs.mkdirSync(kurulu, { recursive: true });
  fs.writeFileSync(path.join(kurulu, 'package.json'), JSON.stringify({ version: '9.9.9' }));
  assert.equal(kuruluDevtoolsSurumu({ dizinler: [kok] }), '9.9.9');
  assert.equal(kuruluDevtoolsSurumu({ dizinler: [kok, path.join(kok, 'yok')] }), '9.9.9');
  fs.writeFileSync(path.join(kurulu, 'package.json'), '{ bozuk');
  assert.equal(kuruluDevtoolsSurumu({ dizinler: [kok] }), '');
  fs.writeFileSync(path.join(kurulu, 'package.json'), JSON.stringify({ version: 'latest' }));
  assert.equal(kuruluDevtoolsSurumu({ dizinler: [kok] }), '');
  assert.equal(kuruluDevtoolsSurumu({ dizinler: [] }), '');
});

test('configDosyadanOku: chromeDevtoolsSurum kurulu paketten çözülür, açık değer kazanır', (t) => {
  const kok = geciciDizin(t, 'kisayol-cfg-');
  fs.writeFileSync(path.join(kok, 'tarayici.json'), JSON.stringify({ uygulama: path.join(kok, 'chrome.exe') }));
  assert.equal(configDosyadanOku(kok, { kuruluSurum: '9.9.9' }).chromeDevtoolsSurum, '9.9.9');
  assert.equal(configDosyadanOku(kok, { kuruluSurum: '' }).chromeDevtoolsSurum, VARSAYILAN_CHROME_DEVTOOLS_SURUM);
  fs.writeFileSync(path.join(kok, 'tarayici.json'), JSON.stringify({ uygulama: path.join(kok, 'chrome.exe'), chromeDevtoolsSurum: '1.15.0' }));
  assert.equal(configDosyadanOku(kok, { kuruluSurum: '9.9.9' }).chromeDevtoolsSurum, '1.15.0');
});

test('configDosyadanOku: nesne olmayan yapılandırma yine açıklayıcı hatayla reddedilir', (t) => {
  const kok = geciciDizin(t, 'kisayol-cfgbozuk-');
  fs.writeFileSync(path.join(kok, 'tarayici.json'), 'null');
  assert.throws(() => configDosyadanOku(kok, { kuruluSurum: '9.9.9' }), /nesne olmalı/);
});

test('kisayolYaz: geçici dizine gerçek kısayol yazar, betiği siler; --sil kaldırır', async (t) => {
  if (process.platform !== 'win32') {
    t.skip('kısayol yazımı yalnız Windows\'ta yapılabilir');
    return;
  }
  if (!(await powershellVarMi())) {
    t.skip('PowerShell bulunamadı');
    return;
  }
  const kok = geciciDizin(t, 'kisayol-yaz-');
  const gecici = geciciDizin(t, 'kisayol-betikcalis-');
  const tanim = kisayolTanimi(config(kok), { yer: 'masaustu', ev: kok });
  const sonuc = await kisayolYaz(tanim, { gecici });
  assert.equal(sonuc.yazildi, tanim.hedefYolu);
  assert.ok(fs.existsSync(tanim.hedefYolu), 'Türkçe adlı kısayol dosyası oluşmalıydı');
  assert.deepEqual(fs.readdirSync(gecici), [], 'betik dosyası çalışma sonrası silinmelidir');
  assert.deepEqual(kisayolSil(tanim), { hedefYolu: tanim.hedefYolu, silindi: true });
  assert.equal(fs.existsSync(tanim.hedefYolu), false);
  assert.deepEqual(kisayolSil(tanim), { hedefYolu: tanim.hedefYolu, silindi: false });
});

test('kisayolYaz: betik başarısızsa açıklayıcı hata verir ve betik yine silinir', async (t) => {
  if (process.platform !== 'win32') {
    t.skip('kısayol yazımı yalnız Windows\'ta yapılabilir');
    return;
  }
  const kok = geciciDizin(t, 'kisayol-hatayaz-');
  const gecici = geciciDizin(t, 'kisayol-hatabetik-');
  const tanim = kisayolTanimi(config(kok), { yer: 'masaustu', ev: kok });
  const cagrilan = [];
  await assert.rejects(
    kisayolYaz(tanim, { gecici, kosuturucu: async (argumanlar) => { cagrilan.push(argumanlar); throw new Error('betik hatası'); } }),
    /Kısayol yazılamadı.*betik hatası/
  );
  assert.equal(cagrilan.length, 1);
  assert.equal(cagrilan[0][cagrilan[0].length - 2], '-File');
  assert.ok(cagrilan[0][cagrilan[0].length - 1].endsWith('.ps1'));
  assert.deepEqual(fs.readdirSync(gecici), []);
});

test('kisayolYaz: Windows dışında reddedilir', async (t) => {
  const kok = geciciDizin(t, 'kisayol-linux-');
  const tanim = kisayolTanimi(config(kok), { yer: 'masaustu', ev: kok });
  await assert.rejects(kisayolYaz(tanim, { platform: 'linux', gecici: kok }), /yalnız Windows/);
});

test('tarayici.mjs kisayol --plan: tanımı basar, hiçbir dosya yazmaz', async (t) => {
  const kok = geciciDizin(t, 'kisayol-cli-');
  fs.writeFileSync(path.join(kok, 'tarayici.json'), JSON.stringify({ uygulama: path.join(kok, 'chrome-win64', 'chrome.exe') }));
  const cikti = await kos(['kisayol', '--yer', 'baslat', '--plan'], kok);
  const tanim = JSON.parse(cikti);
  assert.equal(tanim.hedef, path.join(kok, 'chrome-win64', 'chrome.exe'));
  assert.ok(tanim.hedefYolu.endsWith(path.join('Microsoft', 'Windows', 'Start Menu', 'Programs', 'Test Chrome (ajanlar için).lnk')));
  assert.deepEqual(tanim.argumanlar, BAYRAKLAR);
  assert.deepEqual(fs.readdirSync(kok), ['tarayici.json']);
});

test('tarayici.mjs kisayol: geçersiz yer hata çıkışıyla raporlanır', async (t) => {
  const kok = geciciDizin(t, 'kisayol-clihata-');
  fs.writeFileSync(path.join(kok, 'tarayici.json'), JSON.stringify({ uygulama: path.join(kok, 'chrome.exe') }));
  const hata = await kos(['kisayol', '--yer', 'gorecel', '--plan'], kok).then(() => null, (e) => e);
  assert.ok(hata, 'komut başarısız olmalı');
  assert.notEqual(hata.code, 0);
  assert.match(String(hata.hataCikti || hata.message), /--yer geçersiz/);
});

test('kullanici-kisayol.mjs --plan: Chrome Test p9222.lnk tanımını basar, dosya yazmaz', async (t) => {
  const kok = geciciDizin(t, 'kisayol-kullanici-cli-');
  fs.writeFileSync(path.join(kok, 'tarayici.json'), JSON.stringify({ uygulama: path.join(kok, 'chrome-win64', 'chrome.exe') }));
  const betik = fileURLToPath(new URL('../tarayici/kullanici-kisayol.mjs', import.meta.url));
  const cikti = await kos(['--plan'], kok, betik);
  const tanim = JSON.parse(cikti);
  assert.equal(tanim.hedef, path.join(kok, 'chrome-win64', 'chrome.exe'));
  assert.ok(tanim.hedefYolu.endsWith(path.join('Microsoft', 'Windows', 'Start Menu', 'Programs', 'Chrome Test p9222.lnk')));
  assert.deepEqual(tanim.argumanlar, BAYRAKLAR);
  assert.deepEqual(fs.readdirSync(kok), ['tarayici.json']);
});

test('kullaniciKisayolTanimi: geçici masaüstüne Chrome Test p9222.lnk yazar ve --sil kaldırır', async (t) => {
  if (process.platform !== 'win32') {
    t.skip('kısayol yazımı yalnız Windows\'ta yapılabilir');
    return;
  }
  if (!(await powershellVarMi())) {
    t.skip('PowerShell bulunamadı');
    return;
  }
  const kok = geciciDizin(t, 'kisayol-kullanici-yaz-');
  const gecici = geciciDizin(t, 'kisayol-kullanici-betik-');
  const tanim = kullaniciKisayolTanimi(config(kok), { yer: 'masaustu', ev: kok });
  const sonuc = await kisayolYaz(tanim, { gecici });
  assert.equal(sonuc.yazildi, tanim.hedefYolu);
  assert.ok(fs.existsSync(path.join(kok, 'Desktop', 'Chrome Test p9222.lnk')));
  assert.equal(kisayolSil(tanim).silindi, true);
});
