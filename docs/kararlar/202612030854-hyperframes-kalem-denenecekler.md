---
id: 202612030854-hyperframes-kalem-denenecekler
baslik: "hyperframes-studio ve kalem denenecekler havuzuna taşındı"
tarih: 2026-12-03T08:54:00+03:00
durum: aktif
tur: katalog
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030854","01-yuklenecekler/README.md@v202612030854","01-yuklenecekler/linkler.md@v202612030854","01-yuklenecekler/envanter.md@v202612030854","03-denenecekler/README.md@v202612030854","03-denenecekler/linkler.md@v202612030854"]
---

# hyperframes-studio ve kalem denenecekler havuzuna taşındı

**Sorun:** `hyperframes-studio` ve `kalem` zorunlu katalogda "Video, 3B ve simülasyon" bölümünde duruyordu; kullanıcı ikisini denenecekler havuzuna taşımayı istedi.

**Karar:**
- İki araç zorunlu katalogdan çıkarıldı; `03-denenecekler/README.md` "4. Hazır Uygulama ve Servisler" bölümüne çıkarma notu ve kurulum ipucuyla eklendi. `03-denenecekler/linkler.md` aynı sırayı taşır.
- Envanter kurulum tablosundan #42 ve #44 satırları silindi; numaralar başka araca verilmedi.
- "Kullanım Profili" tablosunda "Video, 3B ve simülasyon" nadir sütunu `anything2explainer, brag, OpenMontage, lemo-opuscar, img2threejs, teardown` olarak kaldı.
- `video altyapısı` sık bölümündeki `hyperframes` CLI ve `remotion` kütüphanesi zorunlu katalogda kaldı.

**Ölçülen:** Zorunlu katalog 48 URL / 12 bölüm: sık 31, ara sıra 5, nadir 12. Denenecekler 52 URL. Envanter 49 kurulum satırı. `node araclar/dogrula.mjs` ve `npm test` geçti.

**Alternatifler:**
- İki aracı katalogda bırakmak: kullanıcı "deneneceklere taşı" dedi; reddedildi.
- `hyperframes` CLI ve `remotion` kütüphanesini de çıkarmak: kullanıcı yalnız `hyperframes-studio` becerisini ve `kalem` aracını saydı; video altyapısı sık bölümü korundu.
- Araçları alternatif havuzuna koymak: kullanıcı denenecekler havuzunu işaret etti; reddedildi.

**Sonuç ve geri alma:** İki araç zorunlu kurulumdan çıktı, bağlantıları ve kurulum ipuçları denenecekler havuzunda korundu. Geri alma, bu commit'i geri almaktır.

## Kod bağı

- README.md
- 01-yuklenecekler/README.md
- 01-yuklenecekler/linkler.md
- 01-yuklenecekler/envanter.md
- 03-denenecekler/README.md
- 03-denenecekler/linkler.md
