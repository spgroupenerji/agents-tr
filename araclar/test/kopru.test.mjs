import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import { gecikmeliKopru } from '../tarayici/kopru.mjs';

function dinle(sunucu, host = '127.0.0.1') {
  return new Promise((cozum, reddet) => {
    sunucu.once('error', reddet);
    sunucu.listen(0, host, () => cozum(sunucu.address().port));
  });
}

function yanitAl(istek) {
  return new Promise((cozum, reddet) => {
    istek.on('response', (yanit) => {
      let govde = '';
      yanit.setEncoding('utf8');
      yanit.on('data', (parca) => (govde += parca));
      yanit.on('end', () => cozum({ durum: yanit.statusCode, govde }));
    });
    istek.on('error', reddet);
    istek.end();
  });
}

// Sunucuyu, açık kalan bağlantıları (yükseltilmiş soketler dahil) sonlandırarak kapatır; böylece test kalık soket yüzünden asılı kalmaz.
function kapat(sunucu, t) {
  const soketler = new Set();
  sunucu.on('connection', (soket) => {
    soketler.add(soket);
    soket.on('close', () => soketler.delete(soket));
  });
  t.after(() => new Promise((cozum) => {
    for (const soket of soketler) soket.destroy();
    sunucu.close(cozum);
  }));
}

// Sahte tarayıcı: /json/version yanıtını, geri yazılacak dizgi ortadan bölünecek biçimde iki parçada yollar; WebSocket yükseltmesinde baytları aynen geri yollar.
function sahteTarayici(t, host = '127.0.0.1') {
  const gorunen = { host: '', yukseltmeHost: '' };
  const sunucu = http.createServer((istek, yanit) => {
    gorunen.host = istek.headers.host;
    const govde = JSON.stringify({ Browser: 'Sahte/1.0', webSocketDebuggerUrl: 'ws://127.0.0.1:' + sunucu.address().port + '/devtools/browser/abc', devtoolsFrontendUrl: '/devtools/inspector.html?ws=127.0.0.1:' + sunucu.address().port + '/devtools/browser/abc' });
    const kes = govde.indexOf(':') + 9;
    yanit.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(govde) });
    yanit.write(govde.slice(0, kes));
    setTimeout(() => {
      yanit.end(govde.slice(kes));
    }, 20);
  });
  sunucu.on('upgrade', (istek, soket) => {
    gorunen.yukseltmeHost = istek.headers.host;
    soket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n');
    soket.on('data', (parca) => soket.write(parca));
    soket.on('error', () => soket.destroy());
  });
  kapat(sunucu, t);
  return { sunucu, gorunen, host };
}

test('köprü: yabancı Host başlığıyla gelen istek reddedilir, tarayıcıya dokunulmaz', async (t) => {
  const tarayici = sahteTarayici(t);
  const gercekPort = await dinle(tarayici.sunucu, tarayici.host);
  let sorgu = 0;
  const kopru = gecikmeliKopru({ gercekPortAl: async () => (sorgu++, { port: gercekPort, host: '127.0.0.1' }) });
  kapat(kopru, t);
  const kopruPort = await dinle(kopru);
  const yanit = await new Promise((cozum) => {
    const soket = net.connect(kopruPort, '127.0.0.1', () => soket.write('GET /json/version HTTP/1.1\r\nHost: saldirgan.example\r\nConnection: close\r\n\r\n'));
    let veri = '';
    soket.setEncoding('utf8');
    soket.on('data', (parca) => (veri += parca));
    soket.on('end', () => cozum(veri));
    soket.on('error', () => cozum(veri));
  });
  assert.match(yanit, /^HTTP\/1\.1 403/);
  assert.equal(sorgu, 0);
});

test('köprü: ilk bağlantıya kadar tarayıcıya dokunmaz, HTTP yanıtında gerçek port köprü portuyla değiştirilir', async (t) => {
  const tarayici = sahteTarayici(t);
  const gercekPort = await dinle(tarayici.sunucu, tarayici.host);
  let sorgu = 0;
  const kopru = gecikmeliKopru({ gercekPortAl: async () => (sorgu++, { port: gercekPort, host: '127.0.0.1' }) });
  const kopruPort = await dinle(kopru);
  kapat(kopru, t);
  assert.equal(sorgu, 0);
  const yanit = await yanitAl(http.get({ host: '127.0.0.1', port: kopruPort, path: '/json/version' }));
  assert.equal(yanit.durum, 200);
  const govde = JSON.parse(yanit.govde);
  assert.equal(govde.webSocketDebuggerUrl, 'ws://127.0.0.1:' + kopruPort + '/devtools/browser/abc');
  assert.equal(govde.devtoolsFrontendUrl, '/devtools/inspector.html?ws=127.0.0.1:' + kopruPort + '/devtools/browser/abc');
  assert.equal(tarayici.gorunen.host, '127.0.0.1:' + gercekPort);
  assert.equal(sorgu, 1);
});

test('köprü: gerçek örnek yalnız ::1 üzerinde dinliyorsa oraya bağlanır, Host başlığı gerçek portu taşır', async (t) => {
  const tarayici = sahteTarayici(t, '::1');
  let gercekPort;
  try {
    gercekPort = await dinle(tarayici.sunucu, tarayici.host);
  } catch {
    t.skip('IPv6 çevrim adresi kullanılamıyor');
    return;
  }
  const kopru = gecikmeliKopru({ gercekPortAl: async () => ({ port: gercekPort, host: '::1' }) });
  const kopruPort = await dinle(kopru);
  kapat(kopru, t);
  const yanit = await yanitAl(http.get({ host: '127.0.0.1', port: kopruPort, path: '/json/version' }));
  assert.equal(yanit.durum, 200);
  assert.equal(JSON.parse(yanit.govde).webSocketDebuggerUrl, 'ws://127.0.0.1:' + kopruPort + '/devtools/browser/abc');
  assert.equal(tarayici.gorunen.host, '127.0.0.1:' + gercekPort);
});

test('köprü: WebSocket yükseltmesi iki yönde bayt aktarır', async (t) => {
  const tarayici = sahteTarayici(t);
  const gercekPort = await dinle(tarayici.sunucu, tarayici.host);
  const kopru = gecikmeliKopru({ gercekPortAl: async () => ({ port: gercekPort, host: '127.0.0.1' }) });
  const kopruPort = await dinle(kopru);
  kapat(kopru, t);
  await new Promise((cozum, reddet) => {
    const istek = http.request({ host: '127.0.0.1', port: kopruPort, headers: { Connection: 'Upgrade', Upgrade: 'websocket' } });
    istek.on('upgrade', (yanit, soket) => {
      try {
        assert.equal(yanit.statusCode, 101);
      } catch (e) {
        reddet(e);
        return;
      }
      let alinan = '';
      soket.on('data', (parca) => {
        alinan += parca;
        if (alinan === 'merhaba') {
          soket.destroy();
          cozum();
        }
      });
      soket.write('merhaba');
    });
    istek.on('error', reddet);
    istek.end();
  });
  assert.equal(tarayici.gorunen.yukseltmeHost, '127.0.0.1:' + gercekPort);
});

test('köprü: bağlantıyı canlı tutan tarayıcıda gövde sonuna kadar ve doğru sırada iletilir', async (t) => {
  const gorunen = { sayi: 0 };
  const sunucu = http.createServer((istek, yanit) => {
    const port = sunucu.address().port;
    const govde = JSON.stringify({ ws: 'ws://127.0.0.1:' + port + '/devtools/browser/cb1f7219-c842-4448-bec2-baa26282c918"', diger: 'ws://127.0.0.1:' + port + '/devtools/page/1' });
    yanit.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(govde), Connection: 'keep-alive' });
    const kes = govde.indexOf('c918') + 2;
    yanit.write(govde.slice(0, kes));
    gorunen.sayi++;
    setTimeout(() => yanit.write(govde.slice(kes)), 10);
  });
  kapat(sunucu, t);
  const gercekPort = await dinle(sunucu);
  const kopru = gecikmeliKopru({ gercekPortAl: async () => ({ port: gercekPort, host: '127.0.0.1' }) });
  const kopruPort = await dinle(kopru);
  kapat(kopru, t);
  const ajan = new http.Agent({ keepAlive: true });
  t.after(() => ajan.destroy());
  const istek = http.get({ host: '127.0.0.1', port: kopruPort, path: '/json/list', agent: ajan, headers: { Connection: 'keep-alive' } });
  const yanit = await Promise.race([yanitAl(istek), new Promise((_, reddet) => setTimeout(() => reddet(new Error('canlı bağlantıda gövde zaman aşımı')), 2000))]);
  assert.equal(yanit.durum, 200);
  const govde = JSON.parse(yanit.govde);
  assert.equal(govde.ws, 'ws://127.0.0.1:' + kopruPort + '/devtools/browser/cb1f7219-c842-4448-bec2-baa26282c918"');
  assert.equal(govde.diger, 'ws://127.0.0.1:' + kopruPort + '/devtools/page/1');
  assert.equal(gorunen.sayi, 1);
});

test('köprü: tarayıcı başlatılamazsa 502 ve açıklayıcı JSON döner', async (t) => {
  const kopru = gecikmeliKopru({ gercekPortAl: async () => { throw new Error('Ayrılan Chrome bulunamadı'); } });
  const kopruPort = await dinle(kopru);
  kapat(kopru, t);
  const yanit = await yanitAl(http.get({ host: '127.0.0.1', port: kopruPort, path: '/json/version' }));
  assert.equal(yanit.durum, 502);
  assert.deepEqual(JSON.parse(yanit.govde), { hata: 'Köprü yukarı akışa bağlanamadı' });
});
