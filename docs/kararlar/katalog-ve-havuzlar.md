# Katalog ve havuz kararları

Katalog beş havuzdan oluşur. Bu dosya havuzların anlamını ve 2026-12-03 – 2026-12-06 arasındaki taşımaları özetler; güncel listeler `01`–`05` dizinlerinin kendi README ve `linkler.md` dosyalarındadır.

## Havuzlar

| Havuz | Ne işe yarar | Kural |
| --- | --- | --- |
| `01-yuklenecekler/` | Sürekli aktif araç, MCP, CLI ve beceriler | Kurulum/güncelleme kapsamı; tüm ajanlarda açık |
| `02-proje-yuklenecekler/` | SEO/GEO, oyun, tersine mühendislik, video/3B | Yalnız kullanıcı seçer ve kurar; kurulum bakmaz |
| `03-denenecekler/` | Denenmemiş ya da 01'den çıkarılmış adaylar | Kurulmaz; adları yalnız silme eşleşmesinde okunur |
| `04-alternatifler/` | 01'den çıkarılmış, arşiv değeri taşıyan araçlar | Kurulmaz; adları yalnız silme eşleşmesinde okunur |
| `05-dokumantasyon/` | İnsan referansı belgeler | Kurulum kapsamı dışı |

- **Beceri tek kök:** bütün 01 becerileri doğrudan `~/.agents/skills/` altına kurulur; `skills-yukle.mjs` yalnız 02 paketlerini (`oyun`, `seo-geo`, `tersine-muhendislik`, `video`) yönetir (2026-12-06).
- **Envanter satır numarası kimliktir:** satır silinince numara başka araca verilmez; kurulum ve doğrulama sayıları çalışma anında envanter satırlarından türetilir.
- **Taşıma bağlantı kaybettirmez:** 01'den çıkan aracın bağlantısı, açıklaması ve kurulum ipucu gittiği havuzda korunur; envanter satırı silinir çünkü o havuzlar kurulum protokolüne girmez.

## Sıklık dönemi (2026-12-03)

Katalog bir süre kullanım sıklığına göre sıralandı: sık 37, ara sıra 5, nadir 24; `10k-websites` sonradan nadir gruba çekildi (36/5/25). Envanterde alan × sıklık "Kullanım Profili" tablosu vardı. **2026-12-06'daki sadeleştirme bu katmanı kaldırdı**; katalog bugün alan başlıklarına göre sıralıdır. Kalan kural: kullanıcının verdiği sıklık bilgisi katalog sırasına ve profile yansıtılır, tahmin edilmez.

## Taşımalar

| Tarih | Araç | Sonuç |
| --- | --- | --- |
| 2026-12-03 05:54 | Oyun, tasarım, uygulama araçları | Oyun ayrı başlık; Stitch, shadcn, canvas-ui ve astryx tasarım ve arayüze; Inkscape, Krita ve Blender uygulama araçlarına |
| 06:23 | Katalog sırası | Sık/ara sıra/nadir grupları; 01 README ve linkler aynı sırada |
| 07:26 | 10k-websites | Sık → nadir |
| 08:04 | unslop, scroll-craft, 10k-websites, canvas-ui, motion-design-skill, stitch, shadcn | 04'e; astryx 01'de kaldı; 3B bölümü videoyla birleşti |
| 08:10 | ui-ux-pro-max, taste-skill, design-auditor | 04'e |
| 08:20 | gsap-skills, astryx, opencut-controller → 03; MarkItDown, Obsidian MCP → 04 | Beş envanter satırı silindi |
| 08:27 | obsidian-skills | 01'e (#68) |
| 08:34 | krita-cli, blender-skills → 03; krita-ai-diffusion aday → 03 | mcp-for-blender 01'de kaldı |
| 08:41 | Kod zekâsı ve yöntem bölümleri; motion | İki bölüm birleşti; motion tasarım ve arayüze |
| 08:54 | hyperframes-studio, kalem | 03'e; hyperframes CLI ve remotion 01'de kaldı |
| 09:03 | craft-anything | 01 tersine mühendisliğe (#69); 320 araçlık MCP varsayılan kapalı |
| 09:21 | rea | 04'e; leanrea, replica-skill ve craft-anything 01'de kaldı |
| 09:24 | humanizer | 04'e; turkish-anti-ai ve watermarks-remover 01'de kaldı |
| 2026-12-06 | be-ambitious, plannotator, strix | 04'e; makineden ve ajan yapılandırmalarından silindi |
