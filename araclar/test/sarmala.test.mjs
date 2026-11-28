import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromeDevtoolsKomutu, komutYoluBul, mcpArgumanlari, shimIcinScript } from '../tarayici/sarmala.mjs';
import { damgaUret } from '../surum.mjs';

function geciciKok(t) {
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'sarmala-test-'));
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

test('shimIcinScript: npm kısayolundan JavaScript yolu çıkarılır, çıkmazsa boş kalır', (t) => {
  const kok = geciciKok(t);
  const shim = path.join(kok, 'arac.cmd');
  fs.writeFileSync(shim, '@ECHO off\r\nGOTO start\r\n:find_dp0\r\nSET dp0=%~dp0\r\n"%_prog%"  "%dp0%\\node_modules\\arac\\build\\cli.js" %*\r\n');
  assert.equal(shimIcinScript(shim), path.join(kok, 'node_modules', 'arac', 'build', 'cli.js'));
  const diger = path.join(kok, 'diger.cmd');
  fs.writeFileSync(diger, '@echo off\r\necho selam\r\n');
  assert.equal(shimIcinScript(diger), '');
});

test('chromeDevtoolsKomutu: config yolu önce, kurulu komut sonra, npx sürümlü düşer', (t) => {
  const kok = geciciKok(t);
  const config = (ek) => ({ chromeDevtoolsSurum: '1.14.0', ...ek });
  const yol = path.join(kok, 'cli.js');
  assert.deepEqual(chromeDevtoolsKomutu(config({ chromeDevtoolsYolu: yol }), { env: { PATH: kok }, kok }), { komut: process.execPath, args: [yol] });
  const kurulu = chromeDevtoolsKomutu(config({}), { env: { PATH: kok }, kok });
  // Makinede kurulu olup olmamasına göre ya kurulu komut (doğrudan script ya da cmd kısayolu) ya da sürümlü npx döner.
  assert.ok(kurulu.komut === process.execPath || /^(npx|cmd)$/.test(path.basename(kurulu.komut)), 'beklenmeyen komut: ' + kurulu.komut);
  assert.ok(kurulu.komut === process.execPath || kurulu.args.includes('-y') || kurulu.args[0] === '/c', 'sürümlü npx ya da kurulu komut argümanı yok');
  const bos = { env: { PATH: '' }, kok, platform: 'linux', varMi: () => false };
  assert.deepEqual(chromeDevtoolsKomutu(config({}), bos), { komut: 'npx', args: ['-y', 'chrome-devtools-mcp@1.14.0'] });
});

test('mcpArgumanlari: köprü adresi ve kapalı veri paylaşımı her zaman önce, yinelenen bayrak yok', () => {
  const config = { slim: true, headless: true, ekArgumanlar: ['--slim', '--category-extensions'] };
  assert.deepEqual(mcpArgumanlari(config, 9231, ['--headless']), ['--browserUrl', 'http://127.0.0.1:9231', '--no-usage-statistics', '--no-performance-crux', '--slim', '--category-extensions', '--headless']);
  assert.equal(mcpArgumanlari({ ekArgumanlar: [] }, 9231, ['--performance-crux']).includes('--no-performance-crux'), false);
});

test('damgaUret: makine saat diliminden bağımsız sabit UTC+3', () => {
  assert.equal(damgaUret(new Date('2026-11-27T23:05:00Z')), 'v202611280205');
  assert.equal(damgaUret(new Date('2026-12-31T20:59:00Z')), 'v202612312359');
  assert.equal(damgaUret(new Date('2027-01-01T00:00:00Z')), 'v202701010300');
});
