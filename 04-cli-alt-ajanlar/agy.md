---
description: "Antigravity CLI (agy) ikinci görüş belgesi: başsız salt okunur çağrı, bayraklar, zarf çözümlemesi, izin reddi, .serena yazması ve bu makinedeki durum."
version: "v202701010421"
---

# agy — Antigravity CLI ikinci görüşü

Adaptör: [cli-alt-ajan/agy.mjs](cli-alt-ajan/agy.mjs) · Beceri: `agy-ikinci-gorus` (`~/.agents/skills/agy-ikinci-gorus/SKILL.md`) · Komut: `node ~/.agents/agents-tr/cli-alt-ajan.mjs sor agy "<istek>" --dizin <repo>`.

## Doğrulanmış gerçekler

| Tür | Başsız çağrı | Salt okunur duruş | Zaman sınırı | Çıktı | Kaynak |
| --- | --- | --- | --- | --- | --- |
| `agy` (1.6.1 ölçümü; bu makinede güncel 1.6.7) | `agy -p "<istek>"` | `--mode plan` | `--print-timeout <sn>s` | `--output-format json`: tek satır zarf (`status`, `response`, `error`, `duration_seconds`, `usage`) | 1, 2, 3 |

**Ölçülen ayrıntılar (agy 1.6.x, bu makine):**
- `--mode plan` ile `--disable-slash-commands` birlikte verilmez: stderr "`--mode plan` etkisiz" uyarır; yalnız `--mode plan` verilir.
- `agy --help` kullanım metnini **stderr'e** yazar; `durum` stdout boş ve çıkış 0 ise stderr'i okur.
- Başsız koşu TTY olmadan güven istemine takılmadı (boş dizin 9 sn; iki dosyalı sıfır git reposu 19 sn); zarf tek satır; stderr boş.
- Kullanıcının global yapılandırmasında Serena etkinse `agy` çalışma dizinine `.serena/` yazar (`project.yml`, `.gitignore`); bilinen yazma sayılır, ağaç değişimi sayılmaz.
- Başsız `agy` çalışma dizini dışındaki dosya okumasını otomatik reddeder: zarf `status: SUCCESS`, boş `response`, `denied_actions: [read_file]` döner; stderr nedeni yazar. `sor` bunu `başsız agy izin reddi (read_file)...` Türkçe hatası ve çıkış 4 ile raporlar; istek çalışma dizini içindeki dosyalarla sınırlanır. Geçerli bir `response` varsa yalnız stderr'deki `auto-denied` uyarısı başarıyı düşürmez, not düşer; eylem adı zarf dışında kaldıysa uydurulmaz (`bilinmeyen eylem`).
- Koşu başına giriş belirteci ~24–26 bin; yanıtlar `file:///` bağlantıları ve ev yolu içerebilir (kayıt ve çıktı maskelenir).

**Dikkat:** Antigravity CLI'de başsız modda onay alınamayan araç eylemi **soft-denied** olur: koşu devam eder, çıkış 0 olabilir; başarı `status` alanından okunur (kaynak 1). Üçüncü taraf kaynaklarda `agy -p`'nin TTY olmayan ortamda kilitlenebileceği bildiriliyor; bu makinede 2026-12-19/20 koşularında kilitlenme görülmedi (TTY'siz 9–106,8 sn); üçüncü taraf raporu `doğrulanmalı`.

## Bu makinedeki durum (2027-01-01)

- `durum`: `agy 1.6.7 — bayraklar tamam`; `agy-ikinci-gorus` becerisi kurulu.
- Canlı `sor agy` (2027-01-01, geçici git deposu): 15,5 sn, çıkış 0, `status: SUCCESS`, ağaç değişmedi; `README.md` dosyasını tek cümleyle özetledi (bilinen `.serena/` yazması not düşüldü).
- Arşiv ölçüm (2026-12-20, bu repo): 106,8 sn özet; 19,7 sn dosya başlığı; ağaç değişmedi.

## Kaynaklar

1 Antigravity CLI başsız mod · 2 Antigravity CLI başvuru · 3 Antigravity CLI reposu. Bağlantılar [15-dokumantasyon §1 ve §4](../15-dokumantasyon/README.md) içindedir.
