---
id: 202612030810-tasarim-becerileri-alternatifler
baslik: "Tasarım becerileri ui-ux-pro-max, taste-skill ve design-auditor alternatiflere taşındı"
tarih: 2026-12-03T08:10:00+03:00
durum: aktif
tur: katalog
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030810","01-yuklenecekler/README.md@v202612030810","01-yuklenecekler/linkler.md@v202612030810","01-yuklenecekler/envanter.md@v202612030810","04-alternatifler/README.md@v202612030810","04-alternatifler/linkler.md@v202612030810"]
---

# Tasarım becerileri alternatiflere taşındı

**Sorun:** `ui-ux-pro-max`, `taste-skill` ve `design-auditor` zorunlu katalogun "Sık kullanılanlar > Tasarım ve arayüz" bölümünde duruyordu; kullanıcı üçünü kaldırıp alternatif kısmına taşımayı istedi.

**Karar:**
- Üç araç zorunlu katalogdan çıkarıldı; `04-alternatifler/README.md` içindeki "2. Tasarım, Arayüz ve Video Alternatifleri" bölümüne çıkarma notu ve kurulum ipucuyla eklendi. `04-alternatifler/linkler.md` aynı sırayı taşır.
- Envanterin kurulum tablosundan üç satır (#22, #25, #30) silindi; numaralar başka araca verilmedi.
- "Kullanım Profili" tablosunda "Tasarım ve arayüz" sık sütunu `impeccable`, `awesome-design-md`, `emilkowalski`, `hallmark`, `color-expert` olarak kaldı.
- Katalog ve `linkler.md` bağlantı dizileri birebir güncellendi; açıklama ve kurulum yöntemleri alternatif havuzunda korundu.

**Ölçülen:** Zorunlu katalog 56 URL / 14 bölüm: sık 33, ara sıra 5, nadir 18. Alternatif havuzu 20 URL / 4 bölüm. Envanter 57 kurulum satırı. `node araclar/dogrula.mjs` ve `npm test` geçti.

**Alternatifler:**
- Üç aracı katalogda bırakıp yalnız profili değiştirmek: kullanıcı "kaldır ve alternatif kısmına taşı" dedi; reddedildi.
- Alternatif havuzda yeni bir tasarım bölümü açmak: mevcut "Tasarım, Arayüz ve Video Alternatifleri" bölümü aynı işi karşılıyor; gereksiz bölüm açılmadı.
- Envanter satırlarını korumak: alternatif havuz kurulum protokolüne girmez; zorunlu kurulumu yanlış vaat ederdi, reddedildi.

**Sonuç ve geri alma:** Üç araç zorunlu kurulumdan çıktı, bağlantıları ve kurulum ipuçları alternatif havuzda korundu. Geri alma, bu commit'i geri almaktır.

## Kod bağı

- README.md
- 01-yuklenecekler/README.md
- 01-yuklenecekler/linkler.md
- 01-yuklenecekler/envanter.md
- 04-alternatifler/README.md
- 04-alternatifler/linkler.md
