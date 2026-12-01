import net from 'node:net';

export const BASLIK_SINIRI_BAYT = 16384;
export const TEMBEL_BASLATMA_ZAMAN_ASIMI_MS = 30000;
export const BEKLETME_TAMAMLAMA_MS = 50;

// Arabelleğin sonu, yeniden yazılacak dizginin başlangıcı olabiliyorsa o kadar bayt tutulur; tutulan kısım sonraki parçayla birleşir.
function bekletmeUzunlugu(metin, eski) {
  for (let n = Math.min(eski.length - 1, metin.length); n > 0; n--) {
    if (eski.startsWith(metin.slice(metin.length - n))) return n;
  }
  return 0;
}

// Bayt akışında eşit uzunluklu bir dizgiyi yenisiyle değiştirir; bağlantı canlı tutulduğunda (veri kesilirse) tutulan kısım kısa süre sonra gönderilir.
function akisYenidenYaz(kaynak, hedef, eski, yeni) {
  let beklet = Buffer.alloc(0);
  let zamanlayici = null;
  const temizle = (tum) => tum.toString('latin1').split(eski).join(yeni);
  const tamamla = () => {
    zamanlayici = null;
    if (!beklet.length) return;
    const tutulan = beklet;
    beklet = Buffer.alloc(0);
    hedef.write(temizle(tutulan), 'latin1');
  };
  kaynak.on('data', (parca) => {
    if (zamanlayici) clearTimeout(zamanlayici);
    const tum = Buffer.concat([beklet, parca]);
    beklet = tum.subarray(tum.length - bekletmeUzunlugu(tum.toString('latin1'), eski));
    hedef.write(temizle(tum.subarray(0, tum.length - beklet.length)), 'latin1');
    if (beklet.length) zamanlayici = setTimeout(tamamla, BEKLETME_TAMAMLAMA_MS);
  });
  kaynak.on('end', tamamla);
  kaynak.on('close', tamamla);
  kaynak.on('error', tamamla);
}

// İstemci başlığını gerçek porta çevirir ve gerçek örneğin sağlıklı olduğu çevrim adresine bağlanır: Host satırı gerçek portu gösterir, HTTP yanıtları köprü portunu geri yazar.
async function baglantiKur(istemci, baslik, kalan, gercekPortAl) {
  let gercek;
  try {
    gercek = await gercekPortAl();
  } catch (e) {
    const govde = JSON.stringify({ hata: e.message });
    istemci.end('HTTP/1.1 502 Bad Gateway\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: ' + Buffer.byteLength(govde) + '\r\nConnection: close\r\n\r\n' + govde);
    return;
  }
  const satirlar = baslik.toString('latin1').split('\r\n');
  const yukseltme = satirlar.some((s) => /^connection:/i.test(s) && /upgrade/i.test(s));
  const yeniden = [satirlar[0], ...satirlar.slice(1).map((s) => (/^host:/i.test(s) ? 'Host: 127.0.0.1:' + gercek.port : s))].join('\r\n');
  const yukari = net.connect({ host: gercek.host, port: gercek.port });
  yukari.once('connect', () => {
    istemci.setTimeout(0);
    yukari.write(Buffer.concat([Buffer.from(yeniden, 'latin1'), kalan]));
    if (yukseltme) yukari.pipe(istemci);
    else akisYenidenYaz(yukari, istemci, '127.0.0.1:' + gercek.port + '/', '127.0.0.1:' + istemci.localPort + '/');
    istemci.pipe(yukari);
    istemci.resume();
  });
  yukari.on('error', () => istemci.destroy());
  yukari.on('close', () => istemci.end());
  istemci.on('close', () => yukari.destroy());
}

// Gecikmeli köprü: ilk bağlantı gelene kadar tarayıcıya dokunmaz; her bağlantıda güncel gerçek portu ve adresini sorar, baytları iki yönde aktarır.
export function gecikmeliKopru({ gercekPortAl }) {
  return net.createServer((istemci) => {
    istemci.setTimeout(TEMBEL_BASLATMA_ZAMAN_ASIMI_MS);
    let tampon = Buffer.alloc(0);
    let baglandi = false;
    const ilerle = (parca) => {
      if (baglandi) return;
      tampon = Buffer.concat([tampon, parca]);
      const son = tampon.indexOf('\r\n\r\n');
      if (son < 0) {
        if (tampon.length > BASLIK_SINIRI_BAYT) istemci.destroy();
        return;
      }
      baglandi = true;
      istemci.pause();
      istemci.removeListener('data', ilerle);
      const baslik = tampon.subarray(0, son + 4);
      const kalan = tampon.subarray(son + 4);
      tampon = null;
      baglantiKur(istemci, baslik, kalan, gercekPortAl);
    };
    istemci.on('data', ilerle);
    istemci.on('timeout', () => istemci.destroy());
    istemci.on('error', () => istemci.destroy());
  });
}
