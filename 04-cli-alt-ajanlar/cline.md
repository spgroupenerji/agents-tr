---
description: "Cline CLI (cline) ikinci görüş belgesi: başsız salt okunur çağrı, plan modu bayrakları, NDJSON çıktı ve doğrulanacaklar."
version: "v202701010421"
---

# cline — Cline CLI ikinci görüşü

Adaptör: [cli-alt-ajan/cline.mjs](cli-alt-ajan/cline.mjs) · Beceri: `cline-ikinci-gorus` (`~/.agents/skills/cline-ikinci-gorus/SKILL.md`) · Komut: `node ~/.agents/agents-tr/cli-alt-ajan.mjs sor cline "<istek>" --dizin <repo>`.

## Doğrulanmış gerçekler

| Tür | Başsız çağrı | Salt okunur duruş | Zaman sınırı | Çıktı | Kaynak |
| --- | --- | --- | --- | --- | --- |
| `cline` | `cline "<istek>" --json -c <dizin> -p -t <sn>` | `-p` (plan modu; varsayılan yolo) | `-t <sn>` | `--json`: NDJSON, `run_result.text` | 8, 9 |

- Çıktı NDJSON'dur; son `run_result` satırının `text` alanı (boşsa hata) yanıt sayılır, `run_result` yoksa son dolu `text` alanı kullanılır; şema canlı doğrulanmadı (`çıktı şeması canlı doğrulanmadı` notu düşer). Sıfır dışı çıkış `hata` sayılır.
- `-p` yazdırma bayrağı değil plan modudur; `-c <dizin>` çalışma dizinini verir, `-t <sn>` zaman aşımıdır. Cline CLI kaynağı varsayılan modun yolo olduğunu yazar (kaynak 9); bu makinede kurulu olmadığı için `-p` ile birlikte izin davranışı doğrulanmadı (`doğrulanmalı`); otomatik onay bayrağı geçilmez.

## Bu makinedeki durum (2027-01-01)

- `durum`: `cline yok`; bu makinede kurulu değil, canlı denenmedi (`doğrulanmalı`).

## Kaynaklar

8 Cline CLI genel bakış · 9 Cline CLI başvuru. Bağlantılar [15-dokumantasyon §1 ve §4](../15-dokumantasyon/README.md) içindedir.
