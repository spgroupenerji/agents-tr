---
description: "Qoder CLI (qodercli) ikinci görüş belgesi: başsız salt okunur çağrı, düz metin çıktı ve başarı ölçütü, doğrulanacaklar ve bu makinedeki durum."
version: "v202701010421"
---

# qodercli — Qoder CLI ikinci görüşü

Adaptör: [cli-alt-ajan/qodercli.mjs](cli-alt-ajan/qodercli.mjs) · Beceri: `qodercli-ikinci-gorus` (`~/.agents/skills/qodercli-ikinci-gorus/SKILL.md`) · Komut: `node ~/.agents/agents-tr/cli-alt-ajan.mjs sor qodercli "<istek>" --dizin <repo>`.

## Doğrulanmış gerçekler

| Tür | Başsız çağrı | Salt okunur duruş | Zaman sınırı | Çıktı | Kaynak |
| --- | --- | --- | --- | --- | --- |
| `qodercli` (npm 1.2.1 kaynak 7; bu makinede 1.2.6) | `qodercli -p "<istek>"` | `doğrulanmalı` | araç zaman aşımı | düz metin (`doğrulanmalı`) | 7 |

- Çıktı düz metindir; başarı için çıkış kodu 0 ve dolu stdout birlikte aranır; hata stderr kuyruğundan okunur.
- Salt okunurluk yalnız isteği saran metinle sağlanır; CLI'nin araç izinleri bu makinede doğrulanmadı (`doğrulanmalı`).
- `durum` bayrak denetimi `-p` bayrağını arar; komut adları `qodercli`, `qoder` sırasıyla aranır.

## Bu makinedeki durum (2027-01-01)

- `durum`: `qodercli 1.2.6 — bayraklar tamam`; `qodercli-ikinci-gorus` becerisi seçilmedi/kurulu değil.
- `sor qodercli` canlı denenmedi (`doğrulanmalı`).

## Kaynaklar

7 Qoder CLI npm kaydı. Bağlantılar [15-dokumantasyon §1 ve §4](../15-dokumantasyon/README.md) içindedir.
