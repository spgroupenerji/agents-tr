import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MOD_AYRI, MOD_ELLE, MOD_PAYLASILAN, argumanlariCoz, configDogrula, dinleyiciAyristir, tarayiciOlustur } from '../tarayici/cekirdek.mjs';

function kurulum(t, secenek = {}) {
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'tarayici-test-'));
  t.after(() => fs.rmSync(kok, { recursive: true, force: true }));
  const ajanUygulama = path.join(kok, 'ajan', 'chrome.exe');
  const kisiselUygulama = path.join(kok, 'kisisel', 'chrome.exe');
  const config = configDogrula({ uygulama: ajanUygulama, yasakUygulama: kisiselUygulama }, { kok });
  const durum = { baslatilan: [], sonlandirilan: [] };
  const canlilar = new Set();
  const yollar = new Map();
  const saglikli = new Set();
  const ortam = {
    platform: 'win32',
    canli: async (pid) => canlilar.has(pid),
    yol: async (pid) => yollar.get(pid) || '',
    dinleyiciler: async () => new Map([...(secenek.dinleyici || [])].map(([port, pider]) => [port, new Set(pider)])),
    saglikli: async (port) => saglikli.has(port),
    baslat: (uygulama, args) => {
      const port = Number(args[0].split('=')[1]);
      durum.baslatilan.push(args);
      canlilar.add(7001);
      yollar.set(7001, uygulama);
      if (!secenek.ciktiMi) saglikli.add(port);
      return { pid: 7001, ciktiMi: secenek.ciktiMi || (() => false) };
    },
    sonlandir: async (pid) => {
      durum.sonlandirilan.push(pid);
      canlilar.delete(pid);
    },
    uyu: async () => {}
  };
  return { kok, ajanUygulama, kisiselUygulama, denetci: tarayiciOlustur({ config, kayitYolu: path.join(kok, 'kayit.json'), ortam }), durum, canlilar, yollar, saglikli, kayitYolu: path.join(kok, 'kayit.json') };
}

test('argumanlariCoz: geçerli biçimler okunur', () => {
  assert.deepEqual(argumanlariCoz(['durum']), { komut: 'durum', ayri: false, sahip: '', port: 0, pid: null });
  assert.deepEqual(argumanlariCoz(['ac', '--ayri', '--sahib', 'zcode', '--port=9231']), { komut: 'ac', ayri: true, sahip: 'zcode', port: 9231, pid: null });
  assert.equal(argumanlariCoz(['kapat', '--pid', '42', '--sahib=dsh']).pid, 42);
});

test('argumanlariCoz: geçersiz komut, seçenek ve değer reddedilir', () => {
  assert.throws(() => argumanlariCoz([]), /Komut geçersiz/);
  assert.throws(() => argumanlariCoz(['sil']), /Komut geçersiz/);
  assert.throws(() => argumanlariCoz(['kapat']), /--pid gerekli/);
  assert.throws(() => argumanlariCoz(['ac', '--behul']), /Bilinmeyen seçenek/);
  assert.throws(() => argumanlariCoz(['ac', '--sahib']), /için değer gerekli/);
  assert.throws(() => argumanlariCoz(['ac', '--sahib', 'boş luk']), /Geçersiz --sahib/);
  assert.throws(() => argumanlariCoz(['ac', '--port=']), /--port için değer gerekli/);
  assert.throws(() => argumanlariCoz(['ac', '--port', '70000']), /geçersiz/);
});

test('configDogrula: eksik alanlar varsayılanlarla tamamlanır', () => {
  const config = configDogrula({ uygulama: path.join(os.tmpdir(), 'chrome.exe') }, { kok: path.join(os.tmpdir(), 'kok') });
  assert.deepEqual(config.portAraligi, { alt: 9222, ust: 9240 });
  assert.equal(config.chromeDevtoolsSurum, '1.14.0');
  assert.equal(config.profilKok, path.join(os.tmpdir(), 'kok', 'tarayici-profiller'));
  assert.equal(config.yasakUygulama, '');
});

test('configDogrula: bozuk alanlar açıklayıcı hatayla reddedilir', () => {
  const kok = path.join(os.tmpdir(), 'kok');
  const gecerli = path.join(os.tmpdir(), 'ajan.exe');
  assert.throws(() => configDogrula(null, { kok }), /nesne olmalı/);
  assert.throws(() => configDogrula({ uygulama: 'gorel/chrome.exe' }, { kok }), /mutlak yol olmalı/);
  assert.throws(() => configDogrula({ uygulama: gecerli, portAraligi: { alt: 9300, ust: 9222 } }, { kok }), /geçersiz/);
  assert.throws(() => configDogrula({ uygulama: gecerli, chromeDevtoolsSurum: 'latest' }, { kok }), /geçersiz/);
  assert.throws(() => configDogrula({ uygulama: gecerli, ekArgumanlar: [' '] }, { kok }), /ekArgumanlar/);
  assert.throws(() => configDogrula({ uygulama: gecerli, yasakUygulama: gecerli }, { kok }), /aynı dosya olamaz/);
});

test('dinleyiciAyristir: netstat, ss ve lsof çıktısı aynı eşlemeyi verir', () => {
  const netstat = '\r\nEtkin Bağlantılar\r\n\r\n  TCP    127.0.0.1:9222         0.0.0.0:0              LISTENING       1660\r\n  TCP    [::1]:9222              [::]:0                 LISTENING       1660\r\n  TCP    127.0.0.1:37777        0.0.0.0:0              LISTENING       11448\r\n  TCP    127.0.0.1:50000        127.0.0.1:50001        ESTABLISHED     12\r\n';
  const ss = 'State Recv-Q Send-Q Local Address:Port Peer Address:Port Process\nLISTEN 0 4096 127.0.0.1:9222 0.0.0.0:* users:(("chrome",pid=1660,fd=5))\nLISTEN 0 128 [::]:80 [::]:*\nLISTEN 0 128 127.0.0.1:37777 0.0.0.0:* users:(("node",pid=11448,fd=20))\n';
  const lsof = 'p1660\nn127.0.0.1:9222\nn[::1]:9222\np11448\nn127.0.0.1:37777\n';
  const beklenen = new Set([1660]);
  assert.deepEqual(dinleyiciAyristir('win32', netstat).get(9222), beklenen);
  assert.deepEqual(dinleyiciAyristir('linux', ss).get(9222), beklenen);
  assert.deepEqual(dinleyiciAyristir('darwin', lsof).get(9222), beklenen);
  for (const platform of ['win32', 'linux', 'darwin']) {
    assert.deepEqual(dinleyiciAyristir(platform, platform === 'linux' ? ss : platform === 'win32' ? netstat : lsof).get(37777), new Set([11448]));
  }
  assert.deepEqual(dinleyiciAyristir('linux', ss).get(80), new Set());
  assert.equal(dinleyiciAyristir('win32', netstat).has(50000), false);
});

test('ac: kayıtlı sağlıklı paylaşılan örnek yeniden kullanılır ve kira eklenir', async (t) => {
  const k = kurulum(t);
  fs.writeFileSync(k.kayitYolu, JSON.stringify([{ pid: 1660, port: 9222, mod: MOD_PAYLASILAN, profil: '', sahipler: [] }]));
  k.canlilar.add(1660);
  k.yollar.set(1660, k.ajanUygulama);
  k.saglikli.add(9222);
  const sonuc = await k.denetci.ac({ sahip: 'zcode' });
  assert.equal(sonuc.pid, 1660);
  assert.deepEqual(sonuc.sahipler, ['zcode']);
  assert.equal(k.durum.baslatilan.length, 0);
  assert.equal(JSON.parse(fs.readFileSync(k.kayitYolu, 'utf8'))[0].sahipler[0], 'zcode');
});

test('ac: ayrı örnek paylaşılan aramaya karışmaz', async (t) => {
  const k = kurulum(t);
  const ayrı = await k.denetci.ac({ ayri: true, sahip: 'zcode' });
  const paylasilan = await k.denetci.ac();
  assert.equal(ayrı.mod, MOD_AYRI);
  assert.equal(paylasilan.mod, MOD_PAYLASILAN);
  assert.equal(k.durum.baslatilan.length, 2);
});

test('ac: portta çalışan ayrılan Chrome benimsenir', async (t) => {
  const k = kurulum(t, { dinleyici: [[9222, [1660]]] });
  k.canlilar.add(1660);
  k.yollar.set(1660, k.ajanUygulama);
  k.saglikli.add(9222);
  const sonuc = await k.denetci.ac();
  assert.deepEqual(sonuc, { pid: 1660, port: 9222, mod: MOD_ELLE, profil: '', sahipler: [] });
  assert.equal(k.durum.baslatilan.length, 0);
});

test('ac: örnek yoksa ayrılan Chrome kendi profiliyle başlatılır', async (t) => {
  const k = kurulum(t);
  const sonuc = await k.denetci.ac();
  assert.deepEqual(k.durum.baslatilan, [['--remote-debugging-port=9222']]);
  assert.equal(sonuc.mod, MOD_PAYLASILAN);
  assert.equal(sonuc.port, 9222);
});

test('ac: dolu port atlanır, açıkça istenen dolu port reddedilir', async (t) => {
  const k = kurulum(t, { dinleyici: [[9222, [555]]] });
  k.canlilar.add(555);
  assert.equal((await k.denetci.ac()).port, 9223);
  await assert.rejects(k.denetci.ac({ port: 9222 }), /alan dışı bir işleme ait: PID 555/);
  await assert.rejects(k.denetci.ac({ port: 9222 }), /alan dışı/);
});

test('ac: kişisel Chrome hiçbir durumda dokunulmaz', async (t) => {
  const k = kurulum(t, { dinleyici: [[9222, [3492]]] });
  k.canlilar.add(3492);
  k.yollar.set(3492, k.kisiselUygulama);
  k.saglikli.add(9222);
  const sonuc = await k.denetci.ac();
  assert.equal(sonuc.pid, 7001);
  await assert.rejects(k.denetci.ac({ port: 9222 }), /kişisel Chrome'a ait; dokunulmadı/);
  await assert.rejects(k.denetci.kapat({ pid: 3492 }), /Alan dışı PID reddedildi/);
  assert.equal(k.durum.sonlandirilan.includes(3492), false);
});

test('ac: örnek hemen kapanırsa açık kalma hatası verilir', async (t) => {
  const k = kurulum(t, { ciktiMi: () => true });
  await assert.rejects(k.denetci.ac(), /uzaktan hata ayıklama kapalı olarak zaten açık/);
});

test('ac --ayri: sabit profil ve ayrı port; aynı sahip aynı örneği alır', async (t) => {
  const k = kurulum(t);
  const profil = path.join(k.kok, 'tarayici-profiller', 'zcode');
  const ilk = await k.denetci.ac({ ayri: true, sahip: 'zcode' });
  assert.deepEqual(k.durum.baslatilan, [['--remote-debugging-port=9222', '--user-data-dir=' + profil]]);
  assert.equal(ilk.profil, profil);
  k.canlilar.delete(7001);
  k.yollar.clear();
  const ikinci = await k.denetci.ac({ ayri: true, sahip: 'antigravity' });
  assert.equal(ikinci.profil, path.join(k.kok, 'tarayici-profiller', 'antigravity'));
  assert.equal(ikinci.port, 9222);
});

test('kapat: kiracılar varken yalnız kira bırakılır, son kiracı örneği kapatır', async (t) => {
  const k = kurulum(t);
  const kayit = await k.denetci.ac({ sahip: 'zcode' });
  await k.denetci.ac({ sahip: 'dsh' });
  assert.deepEqual(await k.denetci.kapat({ pid: kayit.pid, sahip: 'zcode' }), { kiraBirakildi: 7001, kalanKiraci: 1 });
  assert.deepEqual(k.durum.sonlandirilan, []);
  assert.deepEqual(await k.denetci.kapat({ pid: kayit.pid, sahip: 'dsh' }), { kapatildi: 7001 });
  assert.deepEqual(k.durum.sonlandirilan, [7001]);
  assert.equal(fs.readFileSync(k.kayitYolu, 'utf8').trim(), '[]');
});

test('kapat: yolu değişen sürece ve kayıtsız PIDe dokunulmaz; ölü kayıt silinir', async (t) => {
  const k = kurulum(t);
  const kayit = await k.denetci.ac();
  await assert.rejects(k.denetci.kapat({ pid: 999 }), /Alan dışı PID reddedildi/);
  k.yollar.set(kayit.pid, path.join(k.kok, 'baska.exe'));
  await assert.rejects(k.denetci.kapat({ pid: kayit.pid }), /artık ayrılan Chrome'a ait değil/);
  assert.deepEqual(k.durum.sonlandirilan, []);
  k.canlilar.delete(kayit.pid);
  assert.deepEqual(await k.denetci.kapat({ pid: kayit.pid }), { kapatildi: 7001, zatenKapali: true });
});

test('durum: ölü sürece kalan kayıtları budar', async (t) => {
  const k = kurulum(t);
  const kayit = await k.denetci.ac();
  fs.writeFileSync(k.kayitYolu, JSON.stringify([{ pid: 1, port: 9222, mod: MOD_ELLE, sahipler: [] }, { pid: kayit.pid, port: kayit.port, mod: MOD_PAYLASILAN, sahipler: [] }]));
  const sonuc = await k.denetci.durum();
  assert.deepEqual(sonuc, [{ pid: 7001, port: 9222, mod: MOD_PAYLASILAN, profil: '', sahipler: [], devtools: true }]);
  assert.equal(JSON.parse(fs.readFileSync(k.kayitYolu, 'utf8')).length, 1);
});
