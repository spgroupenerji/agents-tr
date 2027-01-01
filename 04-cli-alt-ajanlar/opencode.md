---
description: "OpenCode CLI (opencode) ikinci görüş belgesi: başsız salt okunur çağrı, v2.7.0 run bayrakları, cwd kullanımı, JSON olay çözümlemesi, .serena yazması ve bu makinedeki durum."
version: "v202701010433"
---

# opencode — OpenCode CLI ikinci görüşü

Adaptör: [cli-alt-ajan/opencode.mjs](cli-alt-ajan/opencode.mjs) · Beceri: `opencode-ikinci-gorus` (`~/.agents/skills/opencode-ikinci-gorus/SKILL.md`) · Komut: `node ~/.agents/agents-tr/cli-alt-ajan.mjs sor opencode "<istek>" --dizin <repo>`.

## Doğrulanmış gerçekler

| Tür | Başsız çağrı | Salt okunur duruş | Zaman sınırı | Çıktı | Kaynak |
| --- | --- | --- | --- | --- | --- |
| `opencode` (v2.7.0) | `opencode run "<istek>" --format json --agent explore` | `--agent explore` (yerleşik salt okunur ajan; `plan` `bash`'ı kısıtlamaz) | araç zaman aşımı | `--format json`: satır satır olay; son `text` olayının `part.text` alanı (2027-01-01 canlı) | 4, 5, 6 |

**Ölçülen ayrıntılar (v2.7.0, bu makine):**
- `opencode run --help` bayrakları `--agent`, `--format` (default|json), `--model`, `--session`, `--file`; `--dir` yoktur, çalışma dizini `run` sürecinin cwd'sidir (`sor` cwd'yi kendisi verir).
- `run "<istek>" --format json --agent explore` başsız koşar; çıktı satır satır JSON olup yanıt `type: text` olayının `part.text` alanındadır; stderr boş, çıkış kodu 0. `{"type":"error","error":{"message":"..."}}` olayı ya da sıfır dışı çıkış `hata` sayılır (çıkış 4); kısmi metin başarı sayılmaz.
- Koşu çalışma dizinine `.serena/` yazar (bilinen yazma, ağaç değişimi sayılmaz).
- Bu makinede npm `.cmd` kısayolu `@opencode/cli/bin/opencode.exe` hedefine çözülür; `sor` doğrudan `.exe` koşar (2027-01-01 canlı).
- `durum` bayrak denetimini `run --help` üzerinden yapar; `--version` çıktısı `opencode v2.7.0`.

## Bu makinedeki durum (2027-01-01)

- `durum`: `opencode v2.7.0 — bayraklar tamam`; `opencode-ikinci-gorus` becerisi kurulu.
- Canlı `sor opencode` (2027-01-01, geçici git deposu): 18,1 sn, çıkış 0, ağaç değişmedi; `README.md` dosyasını tek cümleyle özetledi (bilinen `.serena/` yazması not düşüldü).
- Kurulum (npm) bu makinede yapıldı; başka PC'de `opencode` kuruluysa aynı akış `durum` + `sor opencode` ile doğrulanır.

## Kaynaklar

4 OpenCode CLI · 5 OpenCode CLI v1 başvuru · 6 OpenCode ajanları. Bağlantılar [15-dokumantasyon §1 ve §4](../15-dokumantasyon/README.md) içindedir.
