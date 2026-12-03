---
id: 202612030726-10k-websites-nadiren
baslik: "10k-websites kullanım profilinde nadir gruba taşındı"
tarih: 2026-12-03T07:26:00+03:00
durum: aktif
tur: katalog
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030726","01-yuklenecekler/README.md@v202612030726","01-yuklenecekler/linkler.md@v202612030726","01-yuklenecekler/envanter.md@v202612030726"]
---

# 10k-websites kullanım profilinde nadir gruba taşındı

**Sorun:** `10k-websites` katalogda "Sık kullanılanlar > Tasarım ve arayüz" bölümünde ve envanterin "Kullanım Profili" tablosunda "Sık" sütununda duruyordu; kullanıcı aracı nadiren kullandığını bildirdi. Profil tablosu, katalog ve `linkler.md` bu kullanıcı verisiyle hizalandı.

**Karar:**
- Katalogda `10k-websites` satırı "Sık kullanılanlar > Tasarım ve arayüz"ten çıkarıldı; "Nadiren kullanılanlar > Görsel üretim ve arayüz araçları" bölümüne `scroll-craft` ile `canvas-ui` arasına taşındı.
- Envanterin "Kullanım Profili" tablosunda "Tasarım ve arayüz" satırında `10k-websites` "Sık" sütunundan "Nadiren" sütununa alındı.
- `linkler.md` aynı yeni sırayı taşır; bağlantı ve açıklama metni değişmedi, envanter satır numarası (#27) korundu.

**Ölçülen:** Katalog ve `linkler.md` 66 URL ve 16 bölüm taşır; bağlantı dizileri birebir eşittir; sık 36, ara sıra 5, nadir 25. `node araclar/dogrula.mjs` ve `npm test` geçti.

**Alternatifler:**
- Yalnız envanter profil tablosunu değiştirmek: katalog sırası "sık" grubunda kalır ve kullanıcı verisiyle çelişirdi; reddedildi.
- Aracı "Hareket ve animasyon" nadir bölümüne koymak: araç uçtan uca web sitesi üretir, arayüz bölümü daha doğru eşleşmedir; reddedildi.

**Sonuç ve geri alma:** Araç satırı eklenmedi veya silinmedi; yalnız sıklık grubu ve konum değişti. Geri alma, bu commit'i geri almaktır.

## Kod bağı

- README.md
- 01-yuklenecekler/README.md
- 01-yuklenecekler/linkler.md
- 01-yuklenecekler/envanter.md
