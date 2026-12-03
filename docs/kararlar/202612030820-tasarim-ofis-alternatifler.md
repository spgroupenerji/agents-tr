---
id: 202612030820-tasarim-ofis-alternatifler
baslik: "gsap-skills, astryx ve opencut denenecekler'e; MarkItDown ve Obsidian alternatiflere taşındı"
tarih: 2026-12-03T08:20:00+03:00
durum: aktif
tur: katalog
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030820","KURULUM.md@v202612030820","01-yuklenecekler/README.md@v202612030820","01-yuklenecekler/linkler.md@v202612030820","01-yuklenecekler/envanter.md@v202612030820","01-yuklenecekler/arac-rolleri.md@v202612030820","03-denenecekler/README.md@v202612030820","03-denenecekler/linkler.md@v202612030820","04-alternatifler/README.md@v202612030820","04-alternatifler/linkler.md@v202612030820"]
---

# Tasarım ve ofis araçları zorunlu katalogdan çıkarıldı

**Sorun:** `gsap-skills`, `astryx`, `opencut-controller`, `MarkItDown` ve Obsidian MCP köprüsü zorunlu katalogda duruyordu; kullanıcı ilk üçünü denenecekler havuzuna, son ikisini alternatif havuzuna taşıyıp zorunlu katalogdan kaldırmayı istedi.

**Karar:**
- `gsap-skills` ve `astryx` "3. Denenecekler" belgesinin "5. Ön Yüz, Tasarım ve Performans Araçları" bölümüne, `opencut-controller` "4. Hazır Uygulama ve Servisler" bölümüne çıkarma notu ve kurulum ipucuyla eklendi; `03-denenecekler/linkler.md` aynı sırayı taşır. Belgenin kapsamı "denenmemiş ya da zorunlu katalogdan çıkarılmış" olarak genişletildi.
- `MarkItDown` ve Obsidian MCP köprüsü `04-alternatifler/README.md` içinde yeni "5. Ofis ve Belge Alternatifleri" bölümüne alındı; `04-alternatifler/linkler.md` aynı sırayı taşır.
- Zorunlu katalogdan beş satır çıkarıldı; envanter kurulum tablosundan #34, #39, #49, #55 ve #58 satırları silindi, numaralar başka araca verilmedi.
- "Kullanım Profili" tablosunda ofis grubu `docling, officecli` olarak kaldı; hareket sık sütunundan `gsap`, video nadir sütunundan `opencut-controller`, uygulama araçları nadir sütunundan `astryx` çıkarıldı; Tarım ve Enerji profillerinden `markitdown` ve `obsidian` kaldırıldı.
- `KURULUM.md` varsayılan açık listesinde ofis grubu `docling, officecli` oldu ve kullanıcı araçları ifadesi kaldırıldı. `arac-rolleri.md` içindeki Obsidian ve opencut rol satırları silindi; yüzey ölçümü 78 KB'den 77 KB'ye indirildi. Docling açıklaması MarkItDown'ı alternatif havuzdaki araç olarak anar.

**Ölçülen:** Zorunlu katalog 51 URL / 14 bölüm: sık 30, ara sıra 5, nadir 16. Denenecekler 47 URL, alternatif havuzu 22 URL / 5 bölüm. Envanter 52 kurulum satırı. `node araclar/dogrula.mjs` ve `npm test` geçti.

**Alternatifler:**
- Beş aracı katalogda bırakıp yalnız profili değiştirmek: kullanıcı "taşı ve kaldır" dedi; reddedildi.
- MarkItDown ve Obsidian'ı mevcut tasarım/video alternatif bölümüne koymak: ofis ve belge işi ayrı alan; yeni bölüm açıldı.
- Envanter satırlarını korumak: bu havuzlar kurulum protokolüne girmez; zorunlu kurulumu yanlış vaat ederdi, reddedildi.

**Sonuç ve geri alma:** Beş araç zorunlu kurulumdan çıktı, bağlantıları ve kurulum ipuçları ilgili havuzlarda korundu. Geri alma, bu commit'i geri almaktır.

## Kod bağı

- README.md
- KURULUM.md
- 01-yuklenecekler/README.md
- 01-yuklenecekler/linkler.md
- 01-yuklenecekler/envanter.md
- 01-yuklenecekler/arac-rolleri.md
- 03-denenecekler/README.md
- 03-denenecekler/linkler.md
- 04-alternatifler/README.md
- 04-alternatifler/linkler.md
