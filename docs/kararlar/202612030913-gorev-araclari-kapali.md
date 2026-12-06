---
id: 202612030913-gorev-araclari-kapali
baslik: "Görev araçları yüklü kalır, varsayılan kapalıya alındı"
tarih: 2026-12-03T09:13:00+03:00
durum: kapandi
yerine: "202612060729-surekli-aktif-ve-proje-dizini"
tur: kurulum
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030913","KURULUM.md@v202612030913","01-yuklenecekler/envanter.md@v202612030913","01-yuklenecekler/arac-rolleri.md@v202612030913"]
---

# Görev araçları yüklü kalır, varsayılan kapalıya alındı

**Sorun:** Kullanıcı, güvenlik, içerik/SEO ve nadir kullanılan araçların yüklü kalmasını ancak normalde kapalı olup yalnız görev alanında açılmasını istedi. Görsel/veri grubu MCP sunucuları tembel yükleyen platformlarda varsayılan açık yazılıyordu.

**Karar:**
- Görsel/veri grubu (`Inkscape MCP`, `mcp-for-blender`, `geo-optimizer`/geo-mcp, `mcp-gsc`) **görev aracı, her platformda varsayılan kapalı** olarak değiştirildi; kurulumda MCP girdisi kapalı yazılır ve yalnız ilgili görevde açılır.
- Varsayılan açık küme çekirdek araçlar ve ofis grubu (`docling`, `officecli`) ile sınırlandı.
- Güvenlik, içerik/SEO ve nadir bölümlerdeki beceri ve CLI araçları (`strix`, `VibeSec-Skill`, `Agent-Reach`, `open-seo`, `seo-expert`, `awesome-gamedev-agent-skills`, `leanrea`, `replica-skill`, video/3B becerileri) yüklü kalır; bunlar oturum düzeyinde aç/kapa bayrağı taşımadığı için görev anında çağrılır. Zaten kapalı olan `rea` ve `Craft Anything` durumu korundu.
- Envanter satırları #35, #52, #64 ve #65 metinleri; `KURULUM.md` varsayılan açık/görev aracı listeleri ve `arac-rolleri.md` yüzey bütçesi bu karara göre güncellendi.

**Ölçülen:** Zorunlu katalog 49 URL / 12 bölüm ve envanter 50 kurulum satırı değişmedi; yalnız açık/kapalı işaretleri ve kurulum metinleri değişti. `node araclar/dogrula.mjs` ve `npm test` geçti.

**Alternatifler:**
- Tembel yükleyen platformlarda görsel/veri grubunu varsayılan açık bırakmak: kullanıcı "normalde kapalı, yüklensin" dedi; reddedildi.
- Araçları katalogdan çıkarmak: kullanıcı yüklü kalmalarını istedi; reddedildi.
- Becerileri de "kapalı" diye işaretlemek: beceri dizininde oturum düzeyinde aç/kapa yok; görev anında çağrılma zaten geçerli, ek bayrak uydurulmadı.

**Sonuç ve geri alma:** Araçlar kaldırılmadı; yalnız MCP varsayılan durumu ve belge metinleri değişti. Geri alma, bu commit'i geri almaktır.

## Kod bağı

- README.md
- KURULUM.md
- 01-yuklenecekler/envanter.md
- 01-yuklenecekler/arac-rolleri.md
