---
id: 202612030623-kullanim-sikligi-sirasi
baslik: "Katalog kullanım sıklığı sırası: sık, ara sıra ve nadir gruplar"
tarih: 2026-12-03T06:23:00+03:00
durum: aktif
tur: katalog
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030623","01-yuklenecekler/README.md@v202612030623","01-yuklenecekler/linkler.md@v202612030623","01-yuklenecekler/envanter.md@v202612030623"]
---

# Katalog kullanım sıklığı sırası: sık, ara sıra ve nadir gruplar

**Sorun:** Katalog alan başlıklarına göre sıralıydı; kullanım profili envanterde alan × sıklık tablosu olarak duruyordu ve kullanıcının gerçek kullanım verisini taşımıyordu. Kullanıcı, oyun geliştirme, tersine mühendislik, uygulama araçları, video üretim ve kurgu ile 3B modelleme bölümlerini ve yedi görsel üretim aracını nadiren; içerik/arama/SEO araçlarını nadire göre daha sık; kalan araçları sürekli kullandığını bildirdi.

**Karar:**
- Katalog üç gruba ayrıldı: "Sık kullanılanlar", "Ara sıra kullanılanlar", "Nadiren kullanılanlar". Bölüm başlıkları korundu; yalnız sıklık gruplarına göre yerleştirildi.
- Nadir grup 24 URL: `awesome-gamedev-agent-skills`; `rea`, `leanrea`, `replica-skill`; `unslop`, `scroll-craft`, `canvas-ui`, `astryx`, `motion-design-skill`, `stitch`, `shadcn`; `inkscape_mcp`, `krita-cli`, `mcp-for-blender`, `blender-skills`; `hyperframes-studio`, `anything2explainer`, `kalem`, `brag`, `OpenMontage`, `opencut-controller`, `lemo-opuscar`; `img2threejs`, `teardown`.
- Ara sıra grup 5 URL: `Agent-Reach`, `open-seo`, `geo-optimizer-skill`, `mcp-gsc`, `seo-expert`.
- Kalan 37 URL sık gruptadır; kullanıcının "harici ise sürekli kullandıklarım" ifadesi liste dışındaki araçların tamamına uygulandı.
- Karışık bölümler sıklığa göre ayrıldı: `hyperframes` ve `remotion` "Video altyapısı" başlığında sık gruba, diğer video araçları "Video üretim ve kurgu" başlığında nadir gruba alındı; yedi nadir görsel araç "Görsel üretim ve arayüz araçları" başlığında toplandı; `motion-design-skill` "Hareket ve animasyon"dan bu başlığa taşındı.
- `01-yuklenecekler/README.md` ve `linkler.md` aynı yeni sırayı taşır; envanterin 66 satırlık kurulum tablosu ve satır numaraları değişmedi, yalnız "Kullanım Profili" tablosu kullanıcı verisiyle güncellendi.
- Hiçbir bağlantı, açıklama veya bölüm kaldırılmadı; toplam 66 URL korundu.

**Ölçülen:** `01-yuklenecekler/README.md` 66 uzak URL ve 16 bölüm taşır; `linkler.md` aynı sırada 66 URL taşır; sık 37, ara sıra 5, nadir 24. `dogrula` bağlantı dizisi eşitliği ve `npm test` geçti.

**Alternatifler:**
- Bölümleri alan sırasında bırakıp yalnız profile tablosunu güncellemek: kullanıcı "yeniden düzenle" dedi; katalog sırası sıklığı göstermezdi, reddedildi.
- Karışık bölümleri bölmeden nadir araçları sık bölüm içinde bırakmak: kullanıcının nadir verisiyle çelişirdi, reddedildi.
- Envanterin 66 satırını sıklığa göre yeniden numaralamak: kurulum satırı kimlikleri ve atıflar kırılırdı, reddedildi.
- Tarım/Enerji satırlarını kaldırmak: kullanıcının önceki alan profili isteği korundu; satırlar "başlangıç" işaretiyle bırakıldı.

**Sonuç ve geri alma:** Araç satırı eklenmedi veya silinmedi; yalnız katalog sırası, sıklık grupları ve kullanım profili değişti. Geri alma, bu commit'i geri almaktır; kullanıcı profildeki sınıflandırmayı dilediği zaman düzeltebilir.

## Kod bağı

- README.md
- 01-yuklenecekler/README.md
- 01-yuklenecekler/linkler.md
- 01-yuklenecekler/envanter.md
