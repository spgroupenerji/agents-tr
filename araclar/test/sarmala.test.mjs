import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AJAN_ENV, chromeDevtoolsKomutu, kopruAranacakAraliklar, kopruAraligi, kopruDinle, komutYoluBul, mcpArgumanlari, sahipAdi, shimIcinScript } from '../tarayici/sarmala.mjs';
import { configDogrula } from '../tarayici/cekirdek.mjs';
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
  const config = (ek) => ({ chromeDevtoolsSurum: '1.15.0', ...ek });
  const yol = path.join(kok, 'cli.js');
  assert.deepEqual(chromeDevtoolsKomutu(config({ chromeDevtoolsYolu: yol }), { env: { PATH: kok }, kok }), { komut: process.execPath, args: [yol] });
  const kurulu = chromeDevtoolsKomutu(config({}), { env: { PATH: kok }, kok });
  // Makinede kurulu olup olmamasına göre ya kurulu komut (doğrudan script ya da cmd kısayolu) ya da sürümlü npx döner.
  assert.ok(kurulu.komut === process.execPath || /^(npx|cmd)$/.test(path.basename(kurulu.komut)), 'beklenmeyen komut: ' + kurulu.komut);
  assert.ok(kurulu.komut === process.execPath || kurulu.args.includes('-y') || kurulu.args[0] === '/c', 'sürümlü npx ya da kurulu komut argümanı yok');
  const bos = { env: { PATH: '' }, kok, platform: 'linux', varMi: () => false };
  assert.deepEqual(chromeDevtoolsKomutu(config({}), bos), { komut: 'npx', args: ['-y', 'chrome-devtools-mcp@1.15.0'] });
});

test('sahipAdi: ajan adı dosya sistemi güvenli, PID ekli ve sınırlı uzunlukta olur', () => {
  assert.equal(sahipAdi('zcode', 1234), 'zcode-1234');
  assert.equal(sahipAdi('a:b', 7), 'a-b-7');
  assert.equal(sahipAdi('', 7), 'mcp-7');
  assert.equal(sahipAdi('x'.repeat(80), 7), 'x'.repeat(48) + '-7');
});

test('mcpArgumanlari: köprü adresi ve kapalı veri paylaşımı her zaman önce, yinelenen bayrak yok', () => {
  const config = { slim: true, headless: true, ekArgumanlar: ['--slim', '--category-extensions'] };
  assert.deepEqual(mcpArgumanlari(config, 9231, ['--headless']), ['--browserUrl', 'http://127.0.0.1:9231', '--no-usage-statistics', '--no-performance-crux', '--pageIdRouting', '--slim', '--category-extensions', '--headless']);
  assert.equal(mcpArgumanlari({ ekArgumanlar: [] }, 9231, ['--performance-crux']).includes('--no-performance-crux'), false);
});

test('mcpArgumanlari: arka plan sekmeleri açıksa --backgroundNewPages bir kez eklenir', () => {
  assert.deepEqual(mcpArgumanlari({ arkaPlanSekmeleri: true, ekArgumanlar: [] }, 9232), ['--browserUrl', 'http://127.0.0.1:9232', '--no-usage-statistics', '--no-performance-crux', '--pageIdRouting', '--backgroundNewPages']);
  assert.equal(mcpArgumanlari({ arkaPlanSekmeleri: true, ekArgumanlar: ['--backgroundNewPages'] }, 9232).filter((a) => a === '--backgroundNewPages').length, 1);
  assert.equal(mcpArgumanlari({ ekArgumanlar: [] }, 9232).includes('--backgroundNewPages'), false);
});

test('kopruAraligi: bilinen ajan kendi dört portluk aralığını, bilinmeyen genel aralığı alır', () => {
  const config = configDogrula({ uygulama: path.join(os.tmpdir(), 'chrome.exe') }, { kok: path.join(os.tmpdir(), 'kok') });
  assert.equal(AJAN_ENV, 'TARAYICI_AJAN');
  assert.deepEqual(kopruAraligi(config, 'dsh'), { alt: 9232, ust: 9235 });
  assert.deepEqual(kopruAraligi(config, 'opencode'), { alt: 9244, ust: 9247 });
  assert.deepEqual(kopruAraligi(config, 'bilinmeyen'), { alt: 9248, ust: 9260 });
  assert.deepEqual(kopruAraligi(config, ''), { alt: 9248, ust: 9260 });
});

test('kopruAranacakAraliklar: ajan kendi aralığı ardından genel aralığa taşar; bilinmeyen yalnız genel aralık', () => {
  const config = configDogrula({ uygulama: path.join(os.tmpdir(), 'chrome.exe') }, { kok: path.join(os.tmpdir(), 'kok') });
  assert.deepEqual(kopruAranacakAraliklar(config, 'opencode'), [
    { alt: 9244, ust: 9247 },
    { alt: 9248, ust: 9260 }
  ]);
  assert.deepEqual(kopruAranacakAraliklar(config, 'bilinmeyen'), [{ alt: 9248, ust: 9260 }]);
  assert.deepEqual(kopruAranacakAraliklar(config, ''), [{ alt: 9248, ust: 9260 }]);
});

function sahteKopruSunucu(doluPortlar) {
  const sunucu = new EventEmitter();
  sunucu.listen = (port) => process.nextTick(() => {
    if (doluPortlar.has(port)) {
      const hata = new Error('adres kullanımda');
      hata.code = 'EADDRINUSE';
      sunucu.emit('error', hata);
    } else {
      sunucu.emit('listening');
    }
  });
  return sunucu;
}

test('kopruDinle: ajan aralığı dolunca genel aralıktaki ilk boş portu seçer, tüm aralıklar doluysa hata verir', async () => {
  const config = configDogrula({ uygulama: path.join(os.tmpdir(), 'chrome.exe') }, { kok: path.join(os.tmpdir(), 'kok') });
  const araliklar = kopruAranacakAraliklar(config, 'opencode');
  const port = await kopruDinle(sahteKopruSunucu(new Set([9244, 9245, 9246, 9247])), araliklar, new Set());
  assert.equal(port, 9248);
  const hepsiDolu = new Set([9244, 9245, 9246, 9247]);
  for (let p = 9248; p <= 9260; p++) hepsiDolu.add(p);
  await assert.rejects(
    () => kopruDinle(sahteKopruSunucu(hepsiDolu), araliklar, new Set()),
    /boş port kalmadı: 9244-9247, 9248-9260/
  );
});

test('damgaUret: makine saat diliminden bağımsız sabit UTC+3', () => {
  assert.equal(damgaUret(new Date('2026-11-27T23:05:00Z')), 'v202611280205');
  assert.equal(damgaUret(new Date('2026-12-31T20:59:00Z')), 'v202612312359');
  assert.equal(damgaUret(new Date('2027-01-01T00:00:00Z')), 'v202701010300');
});
