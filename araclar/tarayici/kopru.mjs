import net from 'node:net';

export const BASLIK_SINIRI_BAYT = 16384;
export const TEMBEL_BASLATMA_ZAMAN_ASIMI_MS = 30000;
export const BEKLETME_TAMAMLAMA_MS = 50;
export const YUKARI_BAGLANTI_ZAMAN_ASIMI_MS = 5000;
export const HTTP_BOS_ZAMAN_ASIMI_MS = 120000;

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
    // Geri basınç: hedef tamponu doluysa kaynağı durdur, boşalınca sürdür.
    if (!hedef.write(temizle(tum.subarray(0, tum.length - beklet.length)), 'latin1')) {
      kaynak.pause();
      hedef.once('drain', () => kaynak.resume());
    }
    if (beklet.length) zamanlayici = setTimeout(tamamla, BEKLETME_TAMAMLAMA_MS);
  });
  kaynak.on('end', tamamla);
  kaynak.on('close', tamamla);
  kaynak.on('error', tamamla);
}

// İstemci başlığını gerçek porta çevirir ve gerçek örneğin sağlıklı olduğu çevrim adresine bağlanır: Host satırı gerçek portu gösterir, HTTP yanıtları köprü portunu geri yazar.
async function baglantiKur(istemci, baslik, kalan, gercekPortAl) {
  // DNS yeniden bağlama koruması: gelen Host, köprünün kendi döngü adresi olmalı; yabancı Host tarayıcıya hiç ulaşmadan reddedilir.
  const gelenHost = (/^host:\s*(.+)$/im.exec(baslik.toString('latin1')) || [])[1];
  const beklenenHostlar = new Set(['127.0.0.1:' + istemci.localPort, 'localhost:' + istemci.localPort, '[::1]:' + istemci.localPort]);
  if (!gelenHost || !beklenenHostlar.has(gelenHost.trim().toLowerCase())) {
    const govde = JSON.stringify({ hata: 'Köprü yalnız kendi döngü adresinden gelen isteği kabul eder' });
    istemci.end('HTTP/1.1 403 Forbidden\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: ' + Buffer.byteLength(govde) + '\r\nConnection: close\r\n\r\n' + govde);
    return;
  }
  let yukari = null;
  let istemciKapandi = false;
  // Erken kapatma: gerçek port beklenirken istemci kapanırsa upstream denemesi sahipsiz kalmaz.
  const erkenKapanis = () => { istemciKapandi = true; if (yukari) yukari.destroy(); };
  istemci.once('close', erkenKapanis);
  let gercek;
  try {
    gercek = await gercekPortAl();
  } catch (e) {
    // İç hata ayrıntısı istemciye sızdırılmaz; günlük sunucu tarafında kalır.
    console.error('Köprü: gerçek port alınamadı: ' + (e instanceof Error ? e.message : String(e)));
    const govde = JSON.stringify({ hata: 'Köprü yukarı akışa bağlanamadı' });
    if (!istemciKapandi) istemci.end('HTTP/1.1 502 Bad Gateway\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: ' + Buffer.byteLength(govde) + '\r\nConnection: close\r\n\r\n' + govde);
    return;
  }
  if (istemciKapandi) return;
  const satirlar = baslik.toString('latin1').replace(/\r\n/g, '\n').split('\n');
  const yukseltme = satirlar.some((s) => /^connection:/i.test(s) && /upgrade/i.test(s));
  const yeniden = [satirlar[0], ...satirlar.slice(1).map((s) => (/^host:/i.test(s) ? 'Host: 127.0.0.1:' + gercek.port : s))].join('\r\n');
  yukari = net.connect({ host: gercek.host, port: gercek.port });
  const baglantiZamanlayici = setTimeout(() => yukari.destroy(new Error('upstream bağlantı zaman aşımı')), YUKARI_BAGLANTI_ZAMAN_ASIMI_MS);
  yukari.once('connect', () => {
    clearTimeout(baglantiZamanlayici);
    const bosSure = yukseltme ? 0 : HTTP_BOS_ZAMAN_ASIMI_MS;
    istemci.setTimeout(bosSure);
    yukari.setTimeout(bosSure);
    yukari.write(Buffer.concat([Buffer.from(yeniden, 'latin1'), kalan]));
    if (yukseltme) yukari.pipe(istemci);
    else akisYenidenYaz(yukari, istemci, '127.0.0.1:' + gercek.port + '/', '127.0.0.1:' + istemci.localPort + '/');
    istemci.pipe(yukari);
    istemci.resume();
  });
  const bosKapat = () => { istemci.destroy(); if (yukari) yukari.destroy(); };
  istemci.on('timeout', bosKapat);
  yukari.on('timeout', bosKapat);
  yukari.on('error', () => { clearTimeout(baglantiZamanlayici); istemci.destroy(); });
  yukari.on('close', () => { clearTimeout(baglantiZamanlayici); istemci.end(); });
  istemci.on('close', () => { if (yukari) yukari.destroy(); });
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
      const sonCrLf = tampon.indexOf('\r\n\r\n');
      const sonLf = sonCrLf < 0 ? tampon.indexOf('\n\n') : -1;
      const son = sonCrLf >= 0 ? sonCrLf : sonLf;
      const sonUzunluk = sonCrLf >= 0 ? 4 : 2;
      if (son < 0) {
        if (tampon.length > BASLIK_SINIRI_BAYT) istemci.destroy();
        return;
      }
      baglandi = true;
      istemci.pause();
      istemci.removeListener('data', ilerle);
      const baslik = tampon.subarray(0, son + sonUzunluk);
      const kalan = tampon.subarray(son + sonUzunluk);
      tampon = null;
      baglantiKur(istemci, baslik, kalan, gercekPortAl);
    };
    istemci.on('data', ilerle);
    istemci.on('timeout', () => istemci.destroy());
    istemci.on('error', () => istemci.destroy());
  });
}
