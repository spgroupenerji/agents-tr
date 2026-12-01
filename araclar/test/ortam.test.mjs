import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { gercekOrtam } from '../tarayici/cekirdek.mjs';

// Bu sınlar gerçek işletim sisteminin komutlarını kullanır; CI matrisi Windows, macOS ve Linuxta aynı kodu doğrular.
test('gerçek ortam: bu sürecin dinlediği port ve yürütülebilir yolu doğru bulunur', async (t) => {
  const sunucu = net.createServer();
  await new Promise((cozum) => sunucu.listen(0, '127.0.0.1', cozum));
  t.after(() => new Promise((cozum) => sunucu.close(cozum)));
  const port = sunucu.address().port;
  const ortam = gercekOrtam();
  const harita = await ortam.dinleyiciler();
  assert.equal((harita.get(port) || new Set()).has(process.pid), true, 'port ' + port + ' bu sürece eşlenmedi');
  assert.equal(await ortam.canli(process.pid), true);
  assert.match(await ortam.yol(process.pid), /node(\.exe)?$/i);
});

test('gerçek ortam: yalnız IPv6 çevrim adresinde dinleyen port da haritaya girer', async (t) => {
  const sunucu = net.createServer();
  const dinlendi = await new Promise((cozum) => {
    sunucu.once('error', () => cozum(false));
    sunucu.listen(0, '::1', () => cozum(true));
  });
  if (!dinlendi) {
    t.skip('IPv6 çevrim adresi kullanılamıyor');
    return;
  }
  t.after(() => new Promise((cozum) => sunucu.close(cozum)));
  const harita = await gercekOrtam().dinleyiciler();
  assert.equal((harita.get(sunucu.address().port) || new Set()).has(process.pid), true, 'IPv6 dinleyicisi port haritasına eşlenmedi');
});
