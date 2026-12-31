import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DOGRULAMA_TTL_MS, KILIT_OKUMA_DENEMESI, MOD_AYRI, MOD_ELLE, MOD_PAYLASILAN, argumanlariCoz, configDogrula, devtoolsSaglikli, dinleyiciAyristir, sahipTemizle, tarayiciOlustur } from '../tarayici/cekirdek.mjs';

function kurulum(t, secenek = {}) {
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'tarayici-test-'));
  t.after(() => fs.rmSync(kok, { recursive: true, force: true }));
  const ajanUygulama = path.join(kok, 'ajan', 'chrome.exe');
  const kisiselUygulama = path.join(kok, 'kisisel', 'chrome.exe');
  const config = configDogrula({ uygulama: ajanUygulama, yasakUygulama: kisiselUygulama }, { kok });
  const durum = { baslatilan: [], sonlandirilan: [] };
  const canlilar = new Set();
  const yollar = new Map();
  const saglikli = new Map();
  const ortam = {
    platform: 'win32',
    canli: async (pid) => canlilar.has(pid),
    yol: async (pid) => yollar.get(pid) || '',
    dinleyiciler: async () => new Map([...(secenek.dinleyici || [])].map(([port, pider]) => [port, new Set(pider)])),
    saglikli: async (port) => saglikli.get(port) || '',
    baslat: (uygulama, args) => {
      const port = Number(args[0].split('=')[1]);
      durum.baslatilan.push(args);
      canlilar.add(7001);
      yollar.set(7001, uygulama);
      if (!secenek.ciktiMi) saglikli.set(port, '127.0.0.1');
      return { pid: 7001, ciktiMi: secenek.ciktiMi || (() => false) };
    },
    sonlandir: async (pid) => {
      durum.sonlandirilan.push(pid);
      canlilar.delete(pid);
    },
    uyu: async () => {}
  };
  const kayitYolu = path.join(kok, 'kayit.json');
  return { kok, ajanUygulama, kisiselUygulama, config, denetci: tarayiciOlustur({ config, kayitYolu, ortam, kilitBeklemeMs: secenek.kilitBeklemeMs, kilitSuresiMs: secenek.kilitSuresiMs }), durum, canlilar, yollar, saglikli, ortam, kayitYolu };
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

test('argumanlariCoz: kisayol seçenekleri çözülür', () => {
  assert.deepEqual(argumanlariCoz(['kisayol']), { komut: 'kisayol', ayri: false, sahip: '', port: 0, pid: null, yer: 'baslat', plan: false, sil: false });
  assert.deepEqual(argumanlariCoz(['kisayol', '--yer', 'masaustu', '--port', '9300', '--plan']), { komut: 'kisayol', ayri: false, sahip: '', port: 9300, pid: null, yer: 'masaustu', plan: true, sil: false });
  assert.equal(argumanlariCoz(['kisayol', '--sil']).sil, true);
  assert.equal(argumanlariCoz(['kisayol', '--port=9250']).port, 9250);
  assert.equal(argumanlariCoz(['kisayol', '--yer=masaustu']).yer, 'masaustu');
});

test('argumanlariCoz: kisayol geçersiz seçenekleri reddedilir', () => {
  assert.throws(() => argumanlariCoz(['kisayol', '--yer', 'gorecel']), /--yer geçersiz/);
  assert.throws(() => argumanlariCoz(['kisayol', '--port', '0']), /geçersiz/);
  assert.throws(() => argumanlariCoz(['kisayol', '--port', '70000']), /geçersiz/);
  assert.throws(() => argumanlariCoz(['kisayol', '--sahib', 'dsh']), /Bilinmeyen seçenek/);
  assert.throws(() => argumanlariCoz(['kisayol', '--pid', '4']), /Bilinmeyen seçenek/);
  assert.throws(() => argumanlariCoz(['kisayol', '--plan', '--sil']), /birlikte kullanılamaz/);
  assert.throws(() => argumanlariCoz(['kisayol', '--plan=evet']), /değer almaz/);
  assert.throws(() => argumanlariCoz(['kisayol', '--yer']), /için değer gerekli/);
  assert.throws(() => argumanlariCoz(['ac', '--plan']), /Bilinmeyen seçenek/);
  assert.throws(() => argumanlariCoz(['kapat', '--sil']), /Bilinmeyen seçenek/);
});

test('configDogrula: eksik alanlar varsayılanlarla tamamlanır', () => {
  const config = configDogrula({ uygulama: path.join(os.tmpdir(), 'chrome.exe') }, { kok: path.join(os.tmpdir(), 'kok') });
  assert.deepEqual(config.chromePortlari, { alt: 9222, ust: 9228 });
  assert.equal(config.arkaPlanSekmeleri, true);
  assert.equal(config.chromeDevtoolsSurum, '1.17.0');
  assert.equal(config.profilKok, path.join(os.tmpdir(), 'kok', 'tarayici-profiller'));
  assert.equal(config.yasakUygulama, '');
});

test('sahipTemizle ve --sahib: . ve .. reddedilir; profil kökü dışına çıkılamaz', () => {
  assert.equal(sahipTemizle('..'), '');
  assert.equal(sahipTemizle('.'), '');
  assert.equal(sahipTemizle('ajan-42'), 'ajan-42');
  assert.throws(() => argumanlariCoz(['ac', '--sahib', '..']), /Geçersiz --sahib/);
  assert.throws(() => argumanlariCoz(['ac', '--sahib', '.']), /Geçersiz --sahib/);
});

test('configDogrula: bozuk alanlar açıklayıcı hatayla reddedilir', () => {
  const kok = path.join(os.tmpdir(), 'kok');
  const gecerli = path.join(os.tmpdir(), 'ajan.exe');
  assert.throws(() => configDogrula(null, { kok }), /nesne olmalı/);
  assert.throws(() => configDogrula({ uygulama: 'gorel/chrome.exe' }, { kok }), /mutlak yol olmalı/);
  assert.throws(() => configDogrula({ uygulama: gecerli, chromePortlari: { alt: 9300, ust: 9222 } }, { kok }), /geçersiz/);
  assert.throws(() => configDogrula({ uygulama: gecerli, chromePortlari: { alt: 9222.5, ust: 9228 } }, { kok }), /geçersiz/);
  assert.throws(() => configDogrula({ uygulama: gecerli, chromeDevtoolsSurum: 'latest' }, { kok }), /geçersiz/);
  assert.throws(() => configDogrula({ uygulama: gecerli, yasakUygulama: gecerli }, { kok }), /aynı dosya olamaz/);
  assert.throws(() => configDogrula({ uygulama: gecerli, arkaPlanSekmeleri: 'evet' }, { kok }), /arkaPlanSekmeleri/);
  assert.throws(() => configDogrula({ uygulama: gecerli, portAraligi: { alt: 9300, ust: 9310 } }, { kok }), /`portAraligi` kaldırıldı/);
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

// Verilen adres ve portta /json/version yanıtlayan sahte DevTools sunucu; IPv6 çevrim adresi yoksa dinleme reddedilir.
function sahteDevtools(t, host, durumKodu, port = 0) {
  const sunucu = http.createServer((istek, yanit) => {
    yanit.writeHead(durumKodu, { 'Content-Type': 'application/json' });
    yanit.end('{}');
  });
  const dinlendi = new Promise((cozum) => {
    sunucu.once('error', () => cozum(false));
    sunucu.listen(port, host, () => cozum(true));
  });
  t.after(() => new Promise((cozum) => sunucu.close(cozum)));
  return { sunucu, dinlendi };
}

test('devtoolsSaglikli: aynı portta 127.0.0.1 hata verirken ::1 sağlıklıysa ::1 döner, hiçbiri yoksa boş', async (t) => {
  const ipv6 = sahteDevtools(t, '::1', 200);
  if (!(await ipv6.dinlendi)) {
    t.skip('IPv6 çevrim adresi kullanılamıyor');
    return;
  }
  const port = ipv6.sunucu.address().port;
  const ipv4 = sahteDevtools(t, '127.0.0.1', 502, port);
  assert.ok(await ipv4.dinlendi, '127.0.0.1 üzerinde aynı port dinlenemedi');
  assert.equal(await devtoolsSaglikli(port), '::1');
  assert.equal(await devtoolsSaglikli(1), '');
});

test('ac: uygulama yolu doğrulaması TTL içinde bir kez yapılır, süre dolunca yenilenir', async (t) => {
  const k = kurulum(t);
  fs.writeFileSync(k.kayitYolu, JSON.stringify([{ pid: 1660, port: 9222, mod: MOD_ELLE, profil: '', sahipler: [] }]));
  k.canlilar.add(1660);
  k.yollar.set(1660, k.ajanUygulama);
  k.saglikli.set(9222, '127.0.0.1');
  let cagri = 0;
  const asilYol = k.ortam.yol;
  k.ortam.yol = async (pid) => { cagri++; return asilYol(pid); };
  await k.denetci.ac({ sahip: 'ab-1' });
  await k.denetci.ac({ sahip: 'ab-2' });
  assert.equal(cagri, 1);
  const kayit = JSON.parse(fs.readFileSync(k.kayitYolu, 'utf8'));
  assert.equal(typeof kayit[0].dogrulandi, 'number');
  assert.equal(kayit[0].dogrulananUygulama, k.ajanUygulama);
  kayit[0].dogrulandi = Date.now() - DOGRULAMA_TTL_MS - 1;
  fs.writeFileSync(k.kayitYolu, JSON.stringify(kayit));
  await k.denetci.ac({ sahip: 'ab-3' });
  assert.equal(cagri, 2);
  const ileri = JSON.parse(fs.readFileSync(k.kayitYolu, 'utf8'));
  ileri[0].dogrulandi = Date.now() + DOGRULAMA_TTL_MS * 2;
  fs.writeFileSync(k.kayitYolu, JSON.stringify(ileri));
  await k.denetci.ac({ sahip: 'ab-4' });
  assert.equal(cagri, 3);
});

test('kiraVer: daemon kirasını kilit altında ekler, bilinmeyen PID\'e dokunmaz', async (t) => {
  const k = kurulum(t);
  fs.writeFileSync(k.kayitYolu, JSON.stringify([{ pid: 1660, port: 9222, mod: MOD_PAYLASILAN, profil: '', sahipler: [] }]));
  assert.deepEqual(await k.denetci.kiraVer({ pid: 1660, sahip: 'ab-77' }), { kiraEklendi: true });
  assert.deepEqual(JSON.parse(fs.readFileSync(k.kayitYolu, 'utf8'))[0].sahipler, ['ab-77']);
  assert.deepEqual(await k.denetci.kiraVer({ pid: 1660, sahip: 'ab-77' }), { kiraEklendi: false });
  assert.deepEqual(await k.denetci.kiraVer({ pid: 9999, sahip: 'ab-77' }), { kiraEklendi: false });
  assert.deepEqual(await k.denetci.kiraVer({ pid: 1660, sahip: '' }), { kiraEklendi: false });
});

test('ac: kayıtlı sağlıklı paylaşılan örnek yeniden kullanılır ve kira eklenir', async (t) => {
  const k = kurulum(t);
  fs.writeFileSync(k.kayitYolu, JSON.stringify([{ pid: 1660, port: 9222, mod: MOD_PAYLASILAN, profil: '', sahipler: [] }]));
  k.canlilar.add(1660);
  k.yollar.set(1660, k.ajanUygulama);
  k.saglikli.set(9222, '127.0.0.1');
  const sonuc = await k.denetci.ac({ sahip: 'zcode' });
  assert.equal(sonuc.pid, 1660);
  assert.equal(sonuc.host, '127.0.0.1');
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

test('ac: portta çalışan ayrılan Chrome yalnız ::1 üzerinden sağlıklıysa da benimsenir', async (t) => {
  const k = kurulum(t, { dinleyici: [[9222, [1660]]] });
  k.canlilar.add(1660);
  k.yollar.set(1660, k.ajanUygulama);
  k.saglikli.set(9222, '::1');
  const sonuc = await k.denetci.ac();
  assert.deepEqual(sonuc, { pid: 1660, port: 9222, host: '::1', mod: MOD_ELLE, profil: '', sahipler: [] });
  assert.equal(k.durum.baslatilan.length, 0);
});

test('ac: örnek yoksa ayrılan Chrome kendi profiliyle başlatılır', async (t) => {
  const k = kurulum(t);
  const sonuc = await k.denetci.ac();
  assert.deepEqual(k.durum.baslatilan, [['--remote-debugging-port=9222', '--remote-debugging-address=127.0.0.1']]);
  assert.equal(sonuc.mod, MOD_PAYLASILAN);
  assert.equal(sonuc.port, 9222);
  assert.equal(sonuc.host, '127.0.0.1');
  assert.equal(fs.existsSync(k.kayitYolu + '.kilit'), false);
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
  k.saglikli.set(9222, '127.0.0.1');
  const sonuc = await k.denetci.ac();
  assert.equal(sonuc.pid, 7001);
  await assert.rejects(k.denetci.ac({ port: 9222 }), /kişisel Chrome'a ait; dokunulmadı/);
  await assert.rejects(k.denetci.kapat({ pid: 3492 }), /Alan dışı PID reddedildi/);
  assert.equal(k.durum.sonlandirilan.includes(3492), false);
});

test('ac: örnek hemen kapanırsa açık kalma hatası verilir', async (t) => {
  const k = kurulum(t, { ciktiMi: () => true });
  await assert.rejects(k.denetci.ac(), /uzaktan hata ayıklama kapalı olarak zaten açık/);
  assert.equal(fs.existsSync(k.kayitYolu + '.kilit'), false);
});

test('ac --ayri: sabit profil ve ayrı port; aynı sahip aynı örneği alır', async (t) => {
  const k = kurulum(t);
  const profil = path.join(k.kok, 'tarayici-profiller', 'zcode');
  const ilk = await k.denetci.ac({ ayri: true, sahip: 'zcode' });
  assert.deepEqual(k.durum.baslatilan, [['--remote-debugging-port=9222', '--remote-debugging-address=127.0.0.1', '--user-data-dir=' + profil]]);
  assert.equal(ilk.profil, profil);
  k.canlilar.delete(7001);
  k.yollar.clear();
  const ikinci = await k.denetci.ac({ ayri: true, sahip: 'antigravity' });
  assert.equal(ikinci.profil, path.join(k.kok, 'tarayici-profiller', 'antigravity'));
  assert.equal(ikinci.port, 9222);
});

test('ac: başka denetçinin kilidi beklenir; kilit bırakılınca o sırada açılmış örnek benimsenir', async (t) => {
  const k = kurulum(t, { dinleyici: [[9222, [1660]]] });
  fs.writeFileSync(k.kayitYolu + '.kilit', JSON.stringify({ pid: 4242, zaman: Date.now() }));
  k.canlilar.add(4242);
  k.ortam.uyu = async () => {
    fs.unlinkSync(k.kayitYolu + '.kilit');
    k.canlilar.add(1660);
    k.yollar.set(1660, k.ajanUygulama);
    k.saglikli.set(9222, '::1');
  };
  const sonuc = await k.denetci.ac();
  assert.equal(sonuc.pid, 1660);
  assert.equal(sonuc.host, '::1');
  assert.equal(k.durum.baslatilan.length, 0);
  assert.equal(fs.existsSync(k.kayitYolu + '.kilit'), false);
});

test('ac: ölü sürece kalan kilit kaldırılır ve açılış devam eder', async (t) => {
  const k = kurulum(t);
  fs.writeFileSync(k.kayitYolu + '.kilit', JSON.stringify({ pid: 4242, zaman: Date.now() }));
  const sonuc = await k.denetci.ac();
  assert.equal(sonuc.pid, 7001);
  assert.equal(fs.existsSync(k.kayitYolu + '.kilit'), false);
});

test('ac: kilit zaman aşımında açıklayıcı hatayla bırakılır, başkasının kilidi dokunulmaz', async (t) => {
  const k = kurulum(t, { kilitBeklemeMs: 30 });
  fs.writeFileSync(k.kayitYolu + '.kilit', JSON.stringify({ pid: 4242, zaman: Date.now() }));
  k.canlilar.add(4242);
  await assert.rejects(k.denetci.ac(), /kilit.*PID 4242/);
  assert.equal(k.durum.baslatilan.length, 0);
  assert.equal(JSON.parse(fs.readFileSync(k.kayitYolu + '.kilit', 'utf8')).pid, 4242);
});

test('ac: açılış sırasında kilidi devralan başka denetçinin kilidi, iş bitince silinmez', async (t) => {
  const k = kurulum(t);
  k.ortam.dinleyiciler = async () => {
    fs.writeFileSync(k.kayitYolu + '.kilit', JSON.stringify({ pid: 4242, zaman: Date.now(), belirtec: 'baska' }));
    return new Map();
  };
  const sonuc = await k.denetci.ac();
  assert.equal(sonuc.pid, 7001);
  assert.equal(JSON.parse(fs.readFileSync(k.kayitYolu + '.kilit', 'utf8')).pid, 4242);
});

test('ac: bayat kilit silinirken arada başka denetçinin aldığı taze kilit dokunulmaz', async (t) => {
  const k = kurulum(t, { kilitBeklemeMs: 30 });
  fs.writeFileSync(k.kayitYolu + '.kilit', JSON.stringify({ pid: 4242, zaman: Date.now(), belirtec: 'bayat' }));
  k.canlilar.add(5252);
  k.ortam.canli = async (pid) => {
    if (pid === 4242) {
      fs.writeFileSync(k.kayitYolu + '.kilit', JSON.stringify({ pid: 5252, zaman: Date.now(), belirtec: 'taze' }));
      return false;
    }
    return k.canlilar.has(pid);
  };
  await assert.rejects(k.denetci.ac(), /kiliti bırakılmadı: PID 5252/);
  assert.equal(k.durum.baslatilan.length, 0);
  assert.equal(JSON.parse(fs.readFileSync(k.kayitYolu + '.kilit', 'utf8')).pid, 5252);
});

test('ac: bayat kilit kararı ile silme arasında dosya kaybolursa açılış devam eder', async (t) => {
  const k = kurulum(t);
  fs.writeFileSync(k.kayitYolu + '.kilit', JSON.stringify({ pid: 4242, zaman: Date.now(), belirtec: 'bayat' }));
  k.ortam.canli = async (pid) => {
    if (pid === 4242) {
      fs.unlinkSync(k.kayitYolu + '.kilit');
      return false;
    }
    return k.canlilar.has(pid);
  };
  const sonuc = await k.denetci.ac();
  assert.equal(sonuc.pid, 7001);
  assert.equal(fs.existsSync(k.kayitYolu + '.kilit'), false);
});

test('ac: iki denetçi aynı anda açmaya kalkarsa örnek tek kez başlar, öbürü benimser', async (t) => {
  const k = kurulum(t);
  const ikinci = tarayiciOlustur({ config: k.config, kayitYolu: k.kayitYolu, ortam: k.ortam });
  k.ortam.canli = async (pid) => pid === process.pid || k.canlilar.has(pid);
  k.ortam.uyu = (ms) => new Promise((r) => setTimeout(r, ms || 10));
  const saglikliAsil = k.ortam.saglikli;
  k.ortam.saglikli = async (port) => { await new Promise((r) => setTimeout(r, 80)); return saglikliAsil(port); };
  const [a, b] = await Promise.all([k.denetci.ac(), ikinci.ac()]);
  assert.equal(a.pid, 7001);
  assert.equal(b.pid, 7001);
  assert.equal(k.durum.baslatilan.length, 1);
  assert.equal(fs.existsSync(k.kayitYolu + '.kilit'), false);
});

test('ac: uzun kritik bölümde nabız kilidi taze tutar, bekleyen denetçi kilidi çalmaz', async (t) => {
  const k = kurulum(t, { kilitSuresiMs: 300 });
  const ikinci = tarayiciOlustur({ config: k.config, kayitYolu: k.kayitYolu, ortam: k.ortam, kilitBeklemeMs: 8000, kilitSuresiMs: 300 });
  k.ortam.canli = async (pid) => pid === process.pid || k.canlilar.has(pid);
  k.ortam.uyu = (ms) => new Promise((r) => setTimeout(r, ms || 10));
  const saglikliAsil = k.ortam.saglikli;
  k.ortam.saglikli = async (port) => { await new Promise((r) => setTimeout(r, 900)); return saglikliAsil(port); };
  const [a, b] = await Promise.all([k.denetci.ac(), ikinci.ac()]);
  assert.equal(a.pid, 7001);
  assert.equal(b.pid, 7001);
  assert.equal(k.durum.baslatilan.length, 1);
  assert.equal(fs.existsSync(k.kayitYolu + '.kilit'), false);
});

test('ac: okunamayan kilit kısa süre bekledikten sonra kaldırılır ve açılış devam eder', async (t) => {
  const k = kurulum(t);
  fs.writeFileSync(k.kayitYolu + '.kilit', 'bozuk');
  let bekleme = 0;
  k.ortam.uyu = async () => {
    bekleme++;
  };
  const sonuc = await k.denetci.ac();
  assert.equal(sonuc.pid, 7001);
  assert.ok(bekleme >= KILIT_OKUMA_DENEMESI - 1, 'bozuk kilit beklemeden kaldırıldı: ' + bekleme);
  assert.equal(fs.existsSync(k.kayitYolu + '.kilit'), false);
});

test('kapat: elle açılmış örnek kapatılmaz, sahip belirtilince yalnız kira bırakılır', async (t) => {
  const k = kurulum(t);
  const kayit = { pid: 1660, port: 9222, host: '127.0.0.1', mod: MOD_ELLE, profil: '', sahipler: ['zcode'] };
  fs.writeFileSync(k.kayitYolu, JSON.stringify([kayit]));
  k.canlilar.add(1660);
  k.yollar.set(1660, k.ajanUygulama);
  await assert.rejects(k.denetci.kapat({ pid: 1660 }), /Elle açılmış örnek kapatılmaz/);
  assert.deepEqual(await k.denetci.kapat({ pid: 1660, sahip: 'zcode' }), { kiraBirakildi: 1660, kalanKiraci: 0 });
  assert.deepEqual(k.durum.sonlandirilan, []);
  assert.equal(JSON.parse(fs.readFileSync(k.kayitYolu, 'utf8'))[0].sahipler.length, 0);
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
  fs.writeFileSync(k.kayitYolu, JSON.stringify([{ pid: 1, port: 9222, mod: MOD_ELLE, sahipler: [] }, { pid: kayit.pid, port: kayit.port, host: '127.0.0.1', mod: MOD_PAYLASILAN, sahipler: [] }]));
  const sonuc = await k.denetci.durum();
  assert.deepEqual(sonuc, [{ pid: 7001, port: 9222, host: '127.0.0.1', mod: MOD_PAYLASILAN, profil: '', sahipler: [], devtools: true }]);
  assert.equal(JSON.parse(fs.readFileSync(k.kayitYolu, 'utf8')).length, 1);
});

test('kapat: başka kiracı varken --sahib olmadan reddedilir', async (t) => {
  const k = kurulum(t);
  const kayit = await k.denetci.ac({ sahip: 'zcode-7001' });
  k.canlilar.add(7002);
  await k.denetci.ac({ sahip: 'dsh-7002' });
  await assert.rejects(k.denetci.kapat({ pid: kayit.pid }), /Başka kiracılar var/);
  assert.deepEqual(k.durum.sonlandirilan, []);
});

test('kiraBirak: yalnız bu oturumun kirasını bırakır, tarayıcıyı kapatmaz', async (t) => {
  const k = kurulum(t);
  const kayit = await k.denetci.ac({ sahip: 'zcode-7001' });
  k.canlilar.add(7002);
  await k.denetci.ac({ sahip: 'dsh-7002' });
  assert.deepEqual(await k.denetci.kiraBirak({ pid: kayit.pid, sahip: 'zcode-7001' }), { kiraBirakildi: true, kalanKiraci: 1, pid: 7001 });
  assert.deepEqual(JSON.parse(fs.readFileSync(k.kayitYolu, 'utf8'))[0].sahipler, ['dsh-7002']);
  assert.deepEqual(k.durum.sonlandirilan, []);
});

test('ac: ölü ve eski kira sahiplerini budar, canlıyı korur', async (t) => {
  const k = kurulum(t);
  fs.writeFileSync(k.kayitYolu, JSON.stringify([{ pid: 1660, port: 9222, mod: MOD_PAYLASILAN, profil: '', sahipler: ['zcode-1111', 'zcode-2222', 'chrome-devtools'] }]));
  k.canlilar.add(1660);
  k.canlilar.add(1111);
  k.yollar.set(1660, k.ajanUygulama);
  k.saglikli.set(9222, '127.0.0.1');
  const sonuc = await k.denetci.ac();
  assert.deepEqual(sonuc.sahipler, ['zcode-1111']);
  assert.deepEqual(JSON.parse(fs.readFileSync(k.kayitYolu, 'utf8'))[0].sahipler, ['zcode-1111']);
});

test('ac --ayri: sahip adı profil dizini için güvenli hale getirilir', async (t) => {
  const k = kurulum(t);
  const sonuc = await k.denetci.ac({ ayri: true, sahip: 'zcode:1234' });
  assert.equal(sonuc.profil, path.join(k.kok, 'tarayici-profiller', 'zcode-1234'));
  assert.deepEqual(sonuc.sahipler, ['zcode-1234']);
});
