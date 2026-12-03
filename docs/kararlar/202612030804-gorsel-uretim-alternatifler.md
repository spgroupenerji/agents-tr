---
id: 202612030804-gorsel-uretim-alternatifler
baslik: "Görsel üretim araçları alternatiflere taşındı, 3B bölümü video ile birleşti"
tarih: 2026-12-03T08:04:00+03:00
durum: aktif
tur: katalog
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030804","KURULUM.md@v202612030804","01-yuklenecekler/README.md@v202612030804","01-yuklenecekler/linkler.md@v202612030804","01-yuklenecekler/envanter.md@v202612030804","01-yuklenecekler/arac-rolleri.md@v202612030804","04-alternatifler/README.md@v202612030804","04-alternatifler/linkler.md@v202612030804"]
---

# Görsel üretim araçları alternatiflere taşındı, 3B bölümü video ile birleşti

**Sorun:** "Nadiren kullanılanlar > Görsel üretim ve arayüz araçları" bölümü sekiz araç taşıyordu; kullanıcı astryx hariç bölümün alternatif havuzuna taşınıp katalogdan kaldırılmasını ve "3B modelleme ve simülatör" bölümünün "Video üretim ve kurgu" ile birleştirilip yeniden adlandırılmasını istedi.

**Karar:**
- `unslop`, `scroll-craft`, `10k-websites`, `canvas-ui`, `motion-design-skill`, `stitch` ve `shadcn MCP` zorunlu katalogdan çıkarıldı; `04-alternatifler/README.md` içindeki "2. Tasarım, Arayüz ve Video Alternatifleri" bölümüne çıkarma notu ve kurulum ipucuyla taşındı. `04-alternatifler/linkler.md` aynı sırayı taşır.
- `astryx` zorunlu katalogda kaldı ve mevcut "Uygulama araçları" (nadir) bölümüne alındı; kullanıcı sıklık değişikliği bildirmediği için nadir sınıfı korundu. Yerleşim için kullanıcı yanıtı gelmedi; kullanıcı isterse "Tasarım ve arayüz" (sık) ya da ayrı bir arayüz başlığına taşınabilir.
- "3B modelleme ve simülatör" bölümü "Video üretim ve kurgu" ile birleştirildi; yeni bölüm adı "Video, 3B ve simülasyon". `img2threejs` ve `teardown` bu bölümün sonunda kaldı.
- Envanterin kurulum tablosundan çıkarılan yedi satır (#27, #31, #32, #33, #37, #38, #40) silindi; numaralar başka araca verilmedi. "Kullanım Profili" tablosunda "Tasarım ve arayüz" ve "Hareket ve animasyon" nadir sütunları boşaltıldı, `astryx` "Uygulama araçları" nadir sütununa alındı, video ve 3B satırları "Video, 3B ve simülasyon" olarak birleştirildi.
- `arac-rolleri.md` içindeki `stitch` ve `shadcn MCP` rol satırları kaldırıldı; `KURULUM.md` varsayılan açık listesinden `stitch` ve `shadcn MCP` çıkarıldı (yalnız Obsidian köprüsü ve opencut-controller kalır).

**Ölçülen:** Zorunlu katalog 59 URL / 14 bölüm: sık 36, ara sıra 5, nadir 18. Alternatif havuzu 17 URL / 4 bölüm. Envanter 60 kurulum satırı. `01-yuklenecekler/README.md` ve `linkler.md` ile `04-alternatifler/README.md` ve `linkler.md` bağlantı dizileri eşit; `node araclar/dogrula.mjs` ve `npm test` geçti.

**Alternatifler:**
- Bölümü katalogda bırakıp yalnız profil tablosunu değiştirmek: kullanıcı "alternatiflere taşı ve kaldır" dedi; reddedildi.
- `astryx` dahil tüm bölümü alternatiflere taşımak: kullanıcı astryx'i açıkça hariç tuttu; reddedildi.
- 3B bölümünü ayrı bırakmak: kullanıcı video ile birleştirmeyi istedi; reddedildi.
- Envanter satırlarını koruyup yalnız katalogdan çıkarmak: alternatif havuz kurulum protokolüne girmez; satırlar zorunlu kurulumu yanlış vaat ederdi, reddedildi.

**Sonuç ve geri alma:** Yedi araç zorunlu kurulumdan çıktı, açıklamaları ve kurulum ipuçları alternatif havuzunda korundu; hiçbir bağlantı kaybolmadı. Geri alma, bu commit'i geri almaktır.

## Kod bağı

- README.md
- KURULUM.md
- 01-yuklenecekler/README.md
- 01-yuklenecekler/linkler.md
- 01-yuklenecekler/envanter.md
- 01-yuklenecekler/arac-rolleri.md
- 04-alternatifler/README.md
- 04-alternatifler/linkler.md
