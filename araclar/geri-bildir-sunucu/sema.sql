-- Ajan geri bildirim aktarıcısı D1 şeması: atomik sayaçlar, kilitler ve rapor sonuçları.
CREATE TABLE IF NOT EXISTS sayac (
  anahtar TEXT PRIMARY KEY,
  deger INTEGER NOT NULL,
  bitis INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS kilit (
  anahtar TEXT PRIMARY KEY,
  sahip TEXT NOT NULL,
  bitis INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sonuc (
  kimlik TEXT PRIMARY KEY,
  govde TEXT NOT NULL,
  bitis INTEGER NOT NULL
);
