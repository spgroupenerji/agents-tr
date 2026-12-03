---
id: 202612030827-obsidian-skills-envanter
baslik: "obsidian-skills zorunlu kataloğa ve envantere eklendi"
tarih: 2026-12-03T08:27:00+03:00
durum: aktif
tur: katalog
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030827","01-yuklenecekler/README.md@v202612030827","01-yuklenecekler/linkler.md@v202612030827","01-yuklenecekler/envanter.md@v202612030827"]
---

# obsidian-skills zorunlu kataloğa ve envantere eklendi

**Sorun:** Kullanıcı `obsidianmd/obsidian-skills` deposunu envantere eklemeyi istedi; araç zorunlu katalogda ve kurulum envanterinde yoktu.

**Doğrulama:** Depo GitHub API ile 2026-12-03'te doğrulandı: resmî Obsidian deposu, MIT, son release `1.2.3` (tag commit `a53f591`, 2026-11-25) ve `plugins/obsidian/skills/` altında yedi beceri: `obsidian-markdown`, `obsidian-bases`, `json-canvas`, `obsidian-cli`, `obsidian-headless`, `defuddle`, `knap`.

**Karar:**
- Araç "Sık kullanılanlar > Ofis ve belge" bölümüne eklendi; kullanıcı başka bir sıklık bildirmediği için katalogdaki varsayılan sık sınıfı uygulandı.
- Envanterde #68 satırı açıldı: `git clone --depth 1 --branch 1.2.3` (commit `a53f591`) + `plugins/obsidian/skills/` altındaki yedi klasörün skill dizinine kopyalanması; Claude Code plugin marketplace, Antigravity `agy plugin install` ve isteğe bağlı `npx skills add` yolları da yazıldı.
- "Kullanım Profili" tablosunda "Ofis ve belge" sık sütununa `obsidian-skills` eklendi.
- Araç yalnız beceri olduğu için `KURULUM.md` varsayılan açık MCP listesi ve `arac-rolleri.md` rol tablosu değişmedi.

**Ölçülen:** Zorunlu katalog 52 URL / 14 bölüm: sık 31, ara sıra 5, nadir 16. Envanter 53 kurulum satırı. `node araclar/dogrula.mjs` ve `npm test` geçti.

**Alternatifler:**
- Yalnız `npx skills add` ile kurmak: sürüm sabitlenmediği için yinelenen kurulumda farklı commit gelebilirdi; sürümlü klon tercih edildi.
- Aracı alternatif havuza koymak: kullanıcı "envantere ekle" dedi; zorunlu katalog seçildi.
- Sıklık sınıfını nadir yapmak: kullanıcı verisi yok; katalogdaki varsayılan sık sınıfı korundu, kullanıcı dilediğinde düzeltir.

**Sonuç ve geri alma:** Yeni bağlantı ve kurulum satırı eklendi; mevcut satır numaraları değişmedi. Geri alma, bu commit'i geri almaktır.

## Kod bağı

- README.md
- 01-yuklenecekler/README.md
- 01-yuklenecekler/linkler.md
- 01-yuklenecekler/envanter.md
