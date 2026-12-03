---
id: 202612030921-rea-alternatifler
baslik: "REA zorunlu katalogdan çıkarılıp alternatiflere taşındı"
tarih: 2026-12-03T09:21:00+03:00
durum: aktif
tur: katalog
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030921","KURULUM.md@v202612030921","01-yuklenecekler/README.md@v202612030921","01-yuklenecekler/linkler.md@v202612030921","01-yuklenecekler/envanter.md@v202612030921","01-yuklenecekler/arac-rolleri.md@v202612030921","04-alternatifler/README.md@v202612030921","04-alternatifler/linkler.md@v202612030921"]
---

# REA zorunlu katalogdan çıkarılıp alternatiflere taşındı

**Sorun:** `rea` (REA) zorunlu katalogda "Nadiren > Tersine mühendislik" bölümünde ve envanterde #14 satırında duruyordu; kullanıcı aracı kaldırıp alternatiflere taşımayı istedi.

**Karar:**
- `rea` zorunlu katalogdan ve envanter kurulum tablosundan (#14) çıkarıldı; `04-alternatifler/README.md` içinde yeni "6. Tersine Mühendislik Alternatifleri" bölümüne çıkarma notu ve kurulum ipucuyla eklendi. `04-alternatifler/linkler.md` aynı bağlantıyı taşır.
- "Kullanım Profili" tablosunda "Tersine mühendislik ve güvenlik" nadir sütunu `leanrea, replica-skill, craft-anything` olarak kaldı.
- `KURULUM.md` ve `arac-rolleri.md` görev anında açılan araç listelerinden `rea` çıkarıldı; 263 araçlık şema ölçümü zorunlu yüzey bütçesinden düştü.
- `leanrea`, `replica-skill` ve `craft-anything` zorunlu katalogda kaldı.

**Ölçülen:** Zorunlu katalog 48 URL / 12 bölüm: sık 31, ara sıra 5, nadir 12. Alternatif havuzu 23 URL / 6 bölüm. Envanter 49 kurulum satırı. `node araclar/dogrula.mjs` ve `npm test` geçti.

**Alternatifler:**
- Aracı katalogda bırakmak: kullanıcı "kaldır, alternatiflere taşı" dedi; reddedildi.
- Denenecekler havuzuna koymak: kullanıcı alternatifleri işaret etti; reddedildi.
- `leanrea` aracını da çıkarmak: kullanıcı yalnız `rea` aracını saydı; leanrea katalogda kaldı.

**Sonuç ve geri alma:** Araç zorunlu kurulumdan çıktı, bağlantısı ve kurulum ipucu alternatif havuzunda korundu. Geri alma, bu commit'i geri almaktır.

## Kod bağı

- README.md
- KURULUM.md
- 01-yuklenecekler/README.md
- 01-yuklenecekler/linkler.md
- 01-yuklenecekler/envanter.md
- 01-yuklenecekler/arac-rolleri.md
- 04-alternatifler/README.md
- 04-alternatifler/linkler.md
