---
id: 202612030554-katalog-alan-ve-kullanim-profili
baslik: "Katalog alan düzeni ve kullanım profili: oyun, tasarım, uygulama ve tarım/enerji"
tarih: 2026-12-03T05:54:00+03:00
durum: aktif
tur: katalog
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030554","01-yuklenecekler/README.md@v202612030554","01-yuklenecekler/linkler.md@v202612030554","01-yuklenecekler/envanter.md@v202612030554"]
---

# Katalog alan düzeni ve kullanım profili: oyun, tasarım, uygulama ve tarım/enerji

**Sorun:** Katalogda oyun geliştirme araçları kod zekâsı başlığında, Stitch ve shadcn MCP uygulama araçlarında, Blender 3B modelleme başlığında, canvas-ui/astryx ise ayrı bir "Arayüz ve görsel üretim" başlığındaydı. Envanterde hangi aracın hangi işte sık, ara sıra ya da nadiren kullanıldığını gösteren bir katman yoktu; kullanıcı tarım ve enerji işleri için ayrı sık/ara sıra/nadiren profilleri istedi.

**Karar:**
- "Oyun geliştirme" ayrı başlık oldu; `awesome-gamedev-agent-skills` buraya taşındı.
- "Tasarım becerileri" → "Tasarım ve arayüz" oldu; `canvas-ui`, `astryx`, `motion-design-skill`, `stitch` ve `shadcn` bu başlığa alındı.
- "Uygulama araçları" Inkscape, Krita, `mcp-for-blender` ve `blender-skills` ile toplandı; "3B modelleme ve simülatör" yalnız `img2threejs` ve `teardown` ile kaldı.
- Envanterin 66 satırlık kurulum tablosu ve satır numaraları korundu; üstüne "Kullanım Profili" bölümü eklendi. Profil, alan × sık/ara sıra/nadiren tablosudur; Tarım ve Enerji profilleri başlangıç sınıflandırmasıdır ve kullanıcı düzeltir.
- Kullanıcının "en az kullandıklarım" dediği `awesome-gamedev-agent-skills`, `scroll-craft` ve `10k-websites` "Nadiren" satırındadır.
- Katalog sırası alanlara göre değiştiği için envanter numaraları artık `linkler.md` sırasıyla birebir eşleşmez; numaralar kurulum satırı kimliği olarak sabit kaldı ve envanter girişi bu durumu açıklar.

**Ölçülen:** Katalog 14 başlık ve 66 URL; `linkler.md` aynı sırada 66 URL; `dogrula` bağlantı dizisi eşitliğini geçti. Envanter tablosunda satır sayısı ve numaralar değişmedi; kullanım profili 11 alan satırı taşır.

**Alternatifler:**
- Envanteri Sık/Ara sıra/Nadiren bölümlerine ayırıp yeniden numaralamak: 66 satırın kimliği ve kurulum atıfları kırılır; reddedildi.
- Profili ayrı bir dosyaya taşımak: kullanıcı envanter içinde istedi; envanterde tutuldu.
- Tarım/Enerji araçlarını sıfırdan sınıflandırmak: katalogda alana özel araç yok; mevcut ofis, tarayıcı, arama ve 3B araçları başlangıç profili olarak eşlendi, kullanıcı düzeltmesi açık.

**Sonuç ve geri alma:** Araç satırı eklenmedi veya silinmedi; yalnız başlık/konum ve kullanım profili değişti. Geri alma, bu commit'i geri almaktır; kullanıcı profildeki sınıflandırmayı dilediği zaman düzeltebilir.

## Kod bağı

- README.md
- 01-yuklenecekler/README.md
- 01-yuklenecekler/linkler.md
- 01-yuklenecekler/envanter.md
