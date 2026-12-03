---
id: 202612030841-kod-zekasi-bolum-birlestirme
baslik: "Kod zekâsı ve yöntem bölümleri birleştirildi, motion tasarım bölümüne alındı"
tarih: 2026-12-03T08:41:00+03:00
durum: aktif
tur: katalog
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030841","01-yuklenecekler/README.md@v202612030841","01-yuklenecekler/envanter.md@v202612030841"]
---

# Kod zekâsı ve yöntem bölümleri birleştirildi, motion tasarım bölümüne alındı

**Sorun:** Sık grupta "Kod zekâsı ve geliştirme" ile "Yöntem, mimari ve inceleme" ayrı iki bölüm olarak duruyordu; "Hareket ve animasyon" bölümü ise tek araç (`motion`) taşıyordu. Kullanıcı ilk ikisini tek kategori yapmayı ve `motion` aracını mevcut uygun bölümlerden birine almayı istedi.

**Karar:**
- "Kod zekâsı ve geliştirme" ve "Yöntem, mimari ve inceleme" bölümleri "Kod zekâsı, yöntem ve inceleme" adı altında birleştirildi; aradaki başlık kaldırıldı, araç sırası korundu.
- `motion` "Tasarım ve arayüz" bölümünün sonuna alındı; boşalan "Hareket ve animasyon" başlığı kaldırıldı.
- Bağlantı sırası değişmediği için `01-yuklenecekler/linkler.md` içeriği aynı kaldı; yalnız katalog ve envanter damgası yenilendi.
- "Kullanım Profili" tablosunda "Hareket ve animasyon" satırı kaldırıldı; `motion` "Tasarım ve arayüz" sık sütununa eklendi.

**Ölçülen:** Zorunlu katalog 50 URL / 12 bölüm: sık 31, ara sıra 5, nadir 14. Envanter 51 kurulum satırı ve 11 alan satırlı kullanım profili. `node araclar/dogrula.mjs` ve `npm test` geçti.

**Alternatifler:**
- İki bölümü ayrı bırakmak: kullanıcı "tek kategori yap" dedi; reddedildi.
- `motion` aracını birleşik kod bölümüne almak: araç animasyon kütüphanesi, tasarım ve arayüz bölümü daha doğru eşleşme; reddedildi.
- "Hareket ve animasyon" başlığını tek araçla korumak: kullanıcı mevcut bölümlerden birine eklemeyi istedi; reddedildi.

**Sonuç ve geri alma:** Hiçbir bağlantı eklenmedi veya silinmedi; yalnız bölüm başlıkları ve profil satırı değişti. Geri alma, bu commit'i geri almaktır.

## Kod bağı

- README.md
- 01-yuklenecekler/README.md
- 01-yuklenecekler/envanter.md
