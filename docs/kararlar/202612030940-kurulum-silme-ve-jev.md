---
id: 202612030940-kurulum-silme-ve-jev
baslik: "Kurulum silme kuralı hizalandı, jev-ultrafast Chrome DevTools destek aracı olarak tanımlandı"
tarih: 2026-12-03T09:40:00+03:00
durum: aktif
tur: kurulum
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030940","KURULUM.md@v202612030940","01-yuklenecekler/envanter.md@v202612030940","01-yuklenecekler/arac-rolleri.md@v202612030940"]
---

# Kurulum silme kuralı hizalandı, jev-ultrafast destek aracı olarak tanımlandı

**Sorun:** İki tutarsızlık vardı. (1) KURULUM "03-denenecekler/ ve 04-alternatifler/ okunmaz" diyordu, ama silme kuralı `04-alternatifler/` adlarıyla eşleşmeyi gerektiriyordu; ayrıca §0 silme kuralındaki "envanterde olmayan kullanıcı kayıtları" kümesi hazır promptta yoktu ve `03-denenecekler/`e taşınan eski kurulumlar silme kapsamı dışında kalıyordu. (2) `jev-ultrafast` "varsayılan kapalı" diye anılıyordu; oysa Chrome DevTools destek görevinde kullanılan bir CLI'dır, MCP girdisi yoktur.

**Karar:**
- `03-denenecekler/` ve `04-alternatifler/` kurulmaz ve değiştirilmez; yalnız **silme eşleşmesi için ad listesi** okunur.
- Silme kuralı tek metne hizalandı: plana yazılan ve `03-denenecekler/` ya da `04-alternatifler/` adlarıyla eşleşen MCP girdileri, hook'lar ve beceriler; ayrıca envanterde olmayan kullanıcı kayıtları yedek alındıktan sonra silinir. `.env`, kullanıcı verisi ve çalışma dosyaları korunur.
- Hazır promptun 10 ve 11. maddeleri §0 ile aynı kuralı taşır; iki metin arasındaki fark kapatıldı.
- `jev-ultrafast` "varsayılan kapalı görev aracı" yerine **Chrome DevTools destek aracı** olarak tanımlandı: Chrome DevTools görevinde kullanılır, tek başına çalıştırılmaz, MCP girdisi yoktur, yalnız `BU_CDP_URL` ile denetçinin açtığı örneğe bağlanır. Envanter #21, `arac-rolleri.md` rol ve yüzey satırları ile `KURULUM.md` 3, 7 ve 9. maddeleri buna göre güncellendi.

**Ölçülen:** Katalog 47 URL / 12 bölüm ve envanter 48 kurulum satırı değişmedi; yalnız kurulum kuralı ve jev tanımı değişti. `node araclar/dogrula.mjs` ve `npm test` geçti.

**Alternatifler:**
- Silmeyi yalnız `04-alternatifler/` adlarıyla sınırlamak: `03-denenecekler/`e taşınan eski kurulumlar makinede kalırdı; reddedildi.
- `03/04` dosyalarını okumaya tam izin vermek: kurulum kapsamı genişlerdi; yalnız ad listesi okunur.
- `jev-ultrafast` için "varsayılan kapalı" ifadesini korumak: kullanıcı aracın Chrome DevTools destek görevinde olduğunu belirtti; tanım düzeltildi.

**Sonuç ve geri alma:** Bağlantı veya satır eklenmedi/silinmedi; kural ve tanım düzeltildi. Geri alma, bu commit'i geri almaktır.

## Kod bağı

- README.md
- KURULUM.md
- 01-yuklenecekler/envanter.md
- 01-yuklenecekler/arac-rolleri.md
