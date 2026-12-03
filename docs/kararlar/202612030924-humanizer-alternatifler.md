---
id: 202612030924-humanizer-alternatifler
baslik: "humanizer zorunlu katalogdan çıkarılıp alternatiflere taşındı"
tarih: 2026-12-03T09:24:00+03:00
durum: aktif
tur: katalog
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030924","01-yuklenecekler/README.md@v202612030924","01-yuklenecekler/linkler.md@v202612030924","01-yuklenecekler/envanter.md@v202612030924","04-alternatifler/README.md@v202612030924","04-alternatifler/linkler.md@v202612030924"]
---

# humanizer zorunlu katalogdan çıkarılıp alternatiflere taşındı

**Sorun:** `humanizer` zorunlu katalogda "Sık kullanılanlar > Metin ve medya temizliği" bölümünde ve envanterde #60 satırında duruyordu; kullanıcı aracı alternatiflere taşımayı istedi.

**Karar:**
- `humanizer` zorunlu katalogdan ve envanter kurulum tablosundan (#60) çıkarıldı; `04-alternatifler/README.md` içindeki "3. Metin ve İçerik Alternatifleri" bölümüne çıkarma notu ve kurulum ipucuyla eklendi. `04-alternatifler/linkler.md` aynı sırayı taşır.
- "Kullanım Profili" tablosunda "Metin ve medya temizliği" sık sütunu `turkish-anti-ai, watermarks-remover` olarak kaldı.
- Türkçe metin için `turkish-anti-ai-skill` ve medya temizliği için `watermarks-remover` zorunlu katalogda kaldı.

**Ölçülen:** Zorunlu katalog 47 URL / 12 bölüm: sık 30, ara sıra 5, nadir 12. Alternatif havuzu 24 URL / 6 bölüm. Envanter 48 kurulum satırı. `node araclar/dogrula.mjs` ve `npm test` geçti.

**Alternatifler:**
- Aracı katalogda bırakmak: kullanıcı "alternatiflere taşı" dedi; reddedildi.
- `turkish-anti-ai-skill` ile birlikte çıkarmak: kullanıcı yalnız `humanizer` aracını saydı; Türkçe beceri katalogda kaldı.
- Denenecekler havuzuna koymak: kullanıcı alternatifleri işaret etti; reddedildi.

**Sonuç ve geri alma:** Araç zorunlu kurulumdan çıktı, bağlantısı ve kurulum ipucu alternatif havuzunda korundu. Geri alma, bu commit'i geri almaktır.

## Kod bağı

- README.md
- 01-yuklenecekler/README.md
- 01-yuklenecekler/linkler.md
- 01-yuklenecekler/envanter.md
- 04-alternatifler/README.md
- 04-alternatifler/linkler.md
