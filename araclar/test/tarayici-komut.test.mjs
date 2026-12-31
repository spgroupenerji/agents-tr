import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  abKomutArgumanlari,
  agentBrowserKomutu,
  cdBaslatArgumanlari,
  cdKiraSahibi,
  cdKomutArgumanlari,
  cdOturumKimligi,
  cdSahipPid,
  cdpAdresi,
  chromeDevtoolsKomutu,
  disaridaBaslat,
  disaridaKomutBaslat,
  komutYoluBul,
  kurtarilabilirMi,
  oturumAdi,
  shimHedefi,
  shimIcinScript,
  tabGoneMu,
  winArgumanKacis
} from '../tarayici/komut.mjs';

function geciciKok(t) {
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'komut-test-'));
  t.after(() => fs.rmSync(kok, { recursive: true, force: true }));
  return kok;
}

test('komutYoluBul: PATH ve Windows npm genel dizinindeki aracı bulur, bulamazsa boş döner', (t) => {
  const kok = geciciKok(t);
  fs.writeFileSync(path.join(kok, 'ornek-arac.cmd'), '@echo off');
  assert.equal(komutYoluBul('ornek-arac', { env: { PATH: kok }, kok, platform: 'win32' }), path.join(kok, 'ornek-arac.cmd'));
  const npmKoku = path.join(kok, 'npm');
  fs.mkdirSync(npmKoku);
  fs.writeFileSync(path.join(npmKoku, 'genel-arac.cmd'), '@echo off');
  assert.equal(komutYoluBul('genel-arac', { env: { PATH: '', APPDATA: kok }, kok, platform: 'win32' }), path.join(npmKoku, 'genel-arac.cmd'));
  assert.equal(komutYoluBul('yok-boyle-arac', { env: { PATH: kok }, kok, platform: 'linux', varMi: (yol) => yol === path.join(kok, 'ornek-arac.cmd') }), '');
});

test('shimHedefi ve shimIcinScript: .cmd içindeki exe/js hedefini çıkarır', (t) => {
  const kok = geciciKok(t);
  const shim = path.join(kok, 'arac.cmd');
  fs.writeFileSync(shim, '@ECHO off\r\nGOTO start\r\n:find_dp0\r\nSET dp0=%~dp0\r\n"%_prog%"  "%dp0%\\node_modules\\arac\\build\\cli.js" %*\r\n');
  assert.equal(shimHedefi(shim), path.join(kok, 'node_modules', 'arac', 'build', 'cli.js'));
  assert.equal(shimIcinScript(shim), path.join(kok, 'node_modules', 'arac', 'build', 'cli.js'));
  const exeShim = path.join(kok, 'yerel.cmd');
  fs.writeFileSync(exeShim, '@ECHO off\r\n"%~dp0\\node_modules\\yerel\\bin\\yerel-win32-x64.exe" %*\r\n');
  assert.equal(shimHedefi(exeShim), path.join(kok, 'node_modules', 'yerel', 'bin', 'yerel-win32-x64.exe'));
  assert.equal(shimIcinScript(exeShim), '');
});

test('agentBrowserKomutu ve chromeDevtoolsKomutu: kurulu komut ya da kısayol hedefi çözülür', (t) => {
  const kok = geciciKok(t);
  const bin = path.join(kok, 'bin');
  fs.mkdirSync(bin, { recursive: true });
  const abShim = path.join(bin, 'agent-browser.cmd');
  fs.writeFileSync(abShim, '@ECHO off\r\n"%~dp0\\node_modules\\agent-browser\\bin\\agent-browser-win32-x64.exe" %*\r\n');
  fs.mkdirSync(path.join(bin, 'node_modules', 'agent-browser', 'bin'), { recursive: true });
  fs.writeFileSync(path.join(bin, 'node_modules', 'agent-browser', 'bin', 'agent-browser-win32-x64.exe'), '');
  assert.deepEqual(agentBrowserKomutu({ env: { PATH: bin }, kok, platform: 'win32' }), { komut: path.join(bin, 'node_modules', 'agent-browser', 'bin', 'agent-browser-win32-x64.exe'), args: [] });

  const cdShim = path.join(bin, 'chrome-devtools.cmd');
  fs.writeFileSync(cdShim, '@ECHO off\r\n"%_prog%" "%dp0%\\node_modules\\chrome-devtools-mcp\\out\\bin\\chrome-devtools.js" %*\r\n');
  const cdJs = path.join(bin, 'node_modules', 'chrome-devtools-mcp', 'out', 'bin', 'chrome-devtools.js');
  fs.mkdirSync(path.dirname(cdJs), { recursive: true });
  fs.writeFileSync(cdJs, '');
  assert.deepEqual(chromeDevtoolsKomutu({}, { env: { PATH: bin }, kok, platform: 'win32' }), { komut: process.execPath, args: [cdJs] });
  assert.throws(() => agentBrowserKomutu({ env: { PATH: '' }, kok, platform: 'linux', varMi: () => false }), /agent-browser komutu bulunamadı/);
  assert.throws(() => chromeDevtoolsKomutu({}, { env: { PATH: '' }, kok, platform: 'linux', varMi: () => false }), /chrome-devtools komutu bulunamadı/);
});

test('oturumAdi ve cdpAdresi: platform ortamı, açık istek ve güvenli ad', () => {
  assert.equal(oturumAdi({ ZCODE_APP_VERSION: '4' }), 'zcode');
  assert.equal(oturumAdi({ ZCODE_APP_VERSION: '4', TARAYICI_AJAN: 'antigravity' }), 'antigravity');
  assert.equal(oturumAdi({}, 'a/b c.d'), 'a-b-c-d');
  assert.equal(oturumAdi({}), 'varsayilan');
  assert.equal(cdpAdresi('127.0.0.1', 9222), 'http://127.0.0.1:9222');
  assert.equal(cdpAdresi('::1', 9222), 'http://[::1]:9222');
});

test('abKomutArgumanlari: oturum, CDP ve varsayılan pin önde; bağlantı bayrakları reddedilir', () => {
  assert.deepEqual(abKomutArgumanlari('zcode', 'http://127.0.0.1:9222', ['snapshot', '-i']), ['--session', 'zcode', '--cdp', 'http://127.0.0.1:9222', '--pin-tab', 'snapshot', '-i']);
  assert.deepEqual(abKomutArgumanlari('zcode', 'http://127.0.0.1:9222', ['--no-pin-tab', 'snapshot']), ['--session', 'zcode', '--cdp', 'http://127.0.0.1:9222', '--no-pin-tab', 'snapshot']);
  assert.throws(() => abKomutArgumanlari('zcode', 'http://127.0.0.1:9222', ['--cdp', '9222', 'snapshot']), /kabul etmez/);
  assert.throws(() => abKomutArgumanlari('zcode', 'http://127.0.0.1:9222', ['--auto-connect', 'snapshot']), /kabul etmez/);
  assert.throws(() => abKomutArgumanlari('zcode', 'http://127.0.0.1:9222', ['--namespace', 'baska', 'snapshot']), /kabul etmez/);
});

test('cdKomutArgumanlari, cdOturumKimligi ve cdBaslatArgumanlari: oturum ve kapalı telemetri bayrakları', () => {
  const kimlik = cdOturumKimligi('zcode');
  assert.match(kimlik, /^[0-9a-f]{32}$/);
  assert.equal(cdOturumKimligi('zcode'), kimlik);
  assert.notEqual(cdOturumKimligi('antigravity'), kimlik);
  assert.deepEqual(cdKomutArgumanlari(kimlik, ['list_pages', '--output-format=json']), ['--sessionId', kimlik, 'list_pages', '--output-format=json']);
  assert.throws(() => cdKomutArgumanlari(kimlik, ['list_pages', '--sessionId', 'baska']), /kabul etmez/);
  assert.throws(() => cdKomutArgumanlari(kimlik, ['list_pages', '--session-id', 'baska']), /kabul etmez/);
  assert.deepEqual(cdBaslatArgumanlari({ sessionId: kimlik, cdpUrl: 'http://127.0.0.1:9222' }), [
    'start', '--sessionId', kimlik, '--browserUrl', 'http://127.0.0.1:9222',
    '--performanceCrux=false', '--usageStatistics=false', '--backgroundNewPages=true'
  ]);
  assert.equal(cdBaslatArgumanlari({ sessionId: kimlik, cdpUrl: 'http://127.0.0.1:9222', arkaPlanSekmeleri: false }).includes('--backgroundNewPages=true'), false);
});

test('winArgumanKacis: boşluk ve tırnak kaçışı Windows komut satırına uygun', () => {
  assert.equal(winArgumanKacis('basit'), 'basit');
  assert.equal(winArgumanKacis('C:\\Program Files\\chrome.exe'), '"C:\\Program Files\\chrome.exe"');
  assert.equal(winArgumanKacis('a"b'), '"a\\"b"');
  assert.equal(winArgumanKacis('a\\'), 'a\\');
});

test('disaridaBaslat: POSIX dalında detached süreç nesnesi döner, eksik uygulama Türkçe hata verir', () => {
  const sonuc = disaridaBaslat(process.execPath, ['-e', 'setTimeout(()=>{},500)'], { platform: 'linux' });
  assert.equal(Number.isInteger(sonuc.pid), true);
  assert.equal(typeof sonuc.ciktiMi, 'function');
  try { process.kill(sonuc.pid); } catch { /* zaten kapanmış olabilir */ }
  const yok = path.join(os.tmpdir(), 'olmayan-uygulama-' + process.pid);
  assert.throws(() => disaridaBaslat(yok, [], { platform: 'linux' }), /bulunamadı ya da çalıştırılamıyor/);
  assert.throws(() => disaridaKomutBaslat(yok, [], { platform: 'linux' }), /bulunamadı ya da çalıştırılamıyor/);
});

test('tabGoneMu, kurtarilabilirMi ve cdSahipPid: yanlış pozitif ve oturum bağı', () => {
  assert.equal(tabGoneMu('✗ tab_gone: bound tab is gone (target 5C)'), true);
  assert.equal(tabGoneMu('bound tab is gone'), true);
  assert.equal(tabGoneMu('ok'), false);
  assert.equal(tabGoneMu(null), false);
  const hata = { status: 1, stdout: '', stderr: '✗ tab_gone: bound tab is gone (target 5C)' };
  assert.equal(kurtarilabilirMi(hata, ['snapshot', '-i']), true);
  assert.equal(kurtarilabilirMi({ status: 0, stdout: 'tab_gone', stderr: '' }, ['get', 'text', 'body']), false);
  assert.equal(kurtarilabilirMi({ status: 1, stdout: '{"success":false,"error":{"code":"tab_gone"}}', stderr: '' }, ['--json', 'snapshot']), true);
  assert.equal(kurtarilabilirMi({ status: 1, stdout: '', stderr: '✗ error: başka' }, ['snapshot']), false);
  assert.equal(kurtarilabilirMi(hata, ['tab', 'list']), false);
  assert.equal(kurtarilabilirMi(hata, ['--json', 'tab', 'list']), false);
  assert.equal(kurtarilabilirMi(hata, ['snapshot', '--no-pin-tab']), false);
  const kimlik = cdOturumKimligi('zcode');
  assert.equal(cdKiraSahibi(kimlik, 9222, 21384), 'cd-' + kimlik + '-9222-21384');
  assert.equal(cdSahipPid(['ab-23436', cdKiraSahibi(kimlik, 9222, 21384)], kimlik, 9222), 21384);
  assert.equal(cdSahipPid([cdKiraSahibi(kimlik, 9222, 21384)], cdOturumKimligi('baska'), 9222), 0);
  assert.equal(cdSahipPid([cdKiraSahibi(kimlik, 9222, 21384)], kimlik, 9223), 0);
  assert.equal(cdSahipPid(['cd-21384'], kimlik, 9222), 0);
  assert.equal(cdSahipPid(undefined, kimlik, 9222), 0);
});

test('tarayici.ornek.json geçerli JSON ve configDogrula ile uyumlu alanlar taşır', () => {
  const ham = fs.readFileSync(new URL('../tarayici/tarayici.ornek.json', import.meta.url), 'utf8');
  const config = JSON.parse(ham);
  assert.equal(typeof config.uygulama, 'string');
  assert.deepEqual(config.chromePortlari, { alt: 9222, ust: 9228 });
  assert.equal(config.arkaPlanSekmeleri, true);
  assert.equal(Object.hasOwn(config, 'kopruBaslangiclari'), false);
});
