---
id: 202612030903-craft-anything-envanter
baslik: "Craft Anything tersine mühendislik bölümüne ve envantere eklendi"
tarih: 2026-12-03T09:03:00+03:00
durum: aktif
tur: katalog
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030903","KURULUM.md@v202612030903","01-yuklenecekler/README.md@v202612030903","01-yuklenecekler/linkler.md@v202612030903","01-yuklenecekler/envanter.md@v202612030903","01-yuklenecekler/arac-rolleri.md@v202612030903"]
---

# Craft Anything tersine mühendislik bölümüne ve envantere eklendi

**Sorun:** Kullanıcı `storytold/craft-anything` aracını tersine mühendislik bölümüne eklemeyi istedi; araç zorunlu katalogda ve kurulum envanterinde yoktu.

**Doğrulama:** Depo GitHub API ile 2026-12-03'te doğrulandı: Apache-2.0, etkin (son push 2026-12-02), ~47,6 bin yıldız, erken alfa. Son kararlı release `v0.6.1` (2026-11-12); nightly ön sürümleri ayrı. Saf Rust motoru 320 aracı CLI ve MCP olarak sunar (`craft-anything-cli mcp`); imzalı Windows/macOS/Linux/FreeBSD paketleri ve Rust 1.97+ ile kaynaktan derleme yolu var. İnceleme için AI gerekmez; yeniden kurma adımı kodlama ajanı ister.

**Karar:**
- Araç "Nadiren kullanılanlar > Tersine mühendislik" bölümüne eklendi; mevcut `rea`, `leanrea` ve `replica-skill` satırları korundu.
- Envanterde #69 satırı açıldı; kurulum `v0.6.1` release paketleri ya da `git clone --depth 1 --branch v0.6.1` + `cargo install --path apps/craft-anything-cli`, doğrulama `craft-anything-cli doctor` ve `commands` olarak yazıldı.
- MCP yüzeyi 320 araç olduğu için **görev aracı, MCP girdisi varsayılan kapalı** işaretlendi; `KURULUM.md` ve `arac-rolleri.md` görev anında açılan araç listesine eklendi.
- "Kullanım Profili" tablosunda "Tersine mühendislik ve güvenlik" nadir sütununa `craft-anything` eklendi.

**Ölçülen:** Zorunlu katalog 49 URL / 12 bölüm: sık 31, ara sıra 5, nadir 13. Envanter 50 kurulum satırı. `node araclar/dogrula.mjs` ve `npm test` geçti.

**Alternatifler:**
- MCP girdisini varsayılan açık yazmak: 320 araçlık şema bağlam bütçesini zorlar; görev aracı olarak kapalı yazıldı.
- Aracı `03-denenecekler` API tersine mühendislik bölümüne koymak: kullanıcı zorunlu kataloğun tersine mühendislik bölümünü işaret etti; katalog seçildi.
- Nightly sürümü sabitlemek: kararlı `v0.6.1` yeterli ve deterministik; nightly tercih edilmedi.

**Sonuç ve geri alma:** Yeni bağlantı, kurulum satırı ve profil kaydı eklendi; mevcut satır numaraları değişmedi. Geri alma, bu commit'i geri almaktır.

## Kod bağı

- README.md
- KURULUM.md
- 01-yuklenecekler/README.md
- 01-yuklenecekler/linkler.md
- 01-yuklenecekler/envanter.md
- 01-yuklenecekler/arac-rolleri.md
