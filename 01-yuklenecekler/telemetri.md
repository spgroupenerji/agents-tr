---
description: "Çekirdek araçların telemetri tablosu: araç başına varsayılan davranış, kapatma anahtarı ve doğrulama tarihi (2026-12-19 ölçümü)."
version: "v202612252236"
---

# Telemetri

Bu tablo, çekirdek araçların telemetri, kullanım istatistiği ve güncelleme denetimi davranışının tek kaynağıdır; kurulum protokolü bu tabloyu uygular: varsayılanı açık olan her araç kapatma anahtarıyla kapatılır ve kapanışta doğrulanır. Değerler 2026-12-19 gerçek global kurulumunda resmî kaynaklardan (README, yardım çıktıları, kaynak kod) tek tek doğrulanmıştır; araç yeni bir sürümle kurulduğunda ilgili satır yeniden doğrulanır ve tarih tazelenir. Ayar dosyası yeri ölçülmemiş ya da kurulan sürüme göre değişebilen anahtarlar `doğrulanmalı` etiketi taşır.

| Araç | Varsayılan | Kapatma anahtarı | Doğrulama |
| --- | --- | --- | --- |
| Trail-Code | Telemetri açık: `events.nanonets.com`; postinstall betiği anonim `install` olayı gönderir; PostHog ve günlük sürüm denetimi | Kurulum `DO_NOT_TRACK=1` ile yapılır; ilk `trail` komutu `trail telemetry disable`'dır; bütün `trail` komutları `DO_NOT_TRACK=1` taşır (her şeyi geçersiz kılar); ayar dosyası `~/.graft/telemetry.json` | 2026-12-19: `telemetry status` → off, kuyruk 0 |
| chrome-devtools CLI (chrome-devtools-mcp paketi) | Kullanım istatistiği ve CrUX veri paylaşımı varsayılan açık (Google) | `tarayici.mjs cd` daemon başlangıcında `--performanceCrux=false --usageStatistics=false` geçirir; güncelleme denetimi `CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS=1`, kullanım istatistiği ayrıca `CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS=1` ile kapalıdır | 2026-12-25: `chrome-devtools start --help` ve canlı daemon `status` args |
| agent-browser | Resmî ayar tablosunda telemetri/güncelleme denetimi anahtarı yok; varsayılan ağ davranışı prototiple doğrulanmalı (`doğrulanmalı`) | Gerek yok; kurulumda `npm i -g agent-browser@<sürüm>`; `--cdp` ile ayrılmış Chrome'a bağlanır | 2026-12-25: resmî README/configuration.mdx (telemetri anahtarı görülmedi) |
| Serena | Web dashboard açık; her sunucu başlangıcında koşulsuz kullanım raporu (`https://oraios-software.de/serena_usage.php`) ve haber isteği (`serena_news.json`) | MCP girdisi bayrakları `--enable-web-dashboard false --enable-gui-log-window false` ve ortam değişkeni `SERENA_USAGE_REPORTING=false`; haber/sürüm denetimi yalnız dashboard açıkken çalışır; `serena_config.yml` yalnız upstream `serena init` ile şablondan oluşur; araçlarımız dosyayı okumaz/yazmaz/yedeklemez | 2026-12-19: dashboard kapandıktan sonra haber dosyaları sabit kaldı; kullanım raporu Serena 2.1.0 kaynak kodundan doğrulandı |
| docling-mcp | Hugging Face telemetri | `HF_HUB_DISABLE_TELEMETRY=1` ve `DO_NOT_TRACK=1` ortam değişkenleri | 2026-12-19: envanter girdisi |
| context-mode | Telemetri yok ("zero telemetry") | Gerek yok | 2026-12-19: resmî README |
| ripwire | Bildirim yok; ağ çağrısı yok | Gerek yok; kurulumda `DO_NOT_TRACK=1` | 2026-12-19: resmî README ve yardım çıktısı |
| fastsh | Bildirim yok; güncelleme denetimi (`fastsh update`) yalnız elle; yerel istatistik | Gerek yok | 2026-12-19: resmî README |
| OfficeCLI | Bildirim yok | Gerek yok | 2026-12-19: resmî README ve yardım çıktısı |
| context7 | OpenTelemetry desteği isteğe bağlı | Gerek yok (varsayılan kapalı) | 2026-12-19: resmî README |

Güncelleme denetimi ayrı bir telemetri yüzeyidir: Trail `upgrade`, fastsh `update` ve `context-mode upgrade` komutları yalnız elle çağrılır; kurulum ve doğrulama rutinleri bunları çalıştırmaz (2026-12-19: yardım çıktılarıyla doğrulandı). Trail telemetri ayar dosyasının paket güncellemelerinde sıfırlanıp sıfırlanmadığı ölçülmedi (`doğrulanmalı`); güncelleme sonrası `telemetry status` yeniden denetlenir.
