---
description: "ZCode ve Antigravity için kesin olmayan (canlı doğrulanmamış) maddeler, test protokolü ve sonuç tablosu; OpenCode oturum analizinden çıkan düzeltmelerin bu iki platformdaki karşılığı."
version: "v202612231731"
---

# ZCode ve Antigravity — Açık Doğrulamalar

Bu dosya, 2026-12-23 OpenCode oturum analizinden çıkan bulguların ZCode ve Antigravity tarafında **henüz canlı doğrulanmamış** kısımlarını ve bunları kendi oturumunda test edip sonucu işleyecek ajan talimatını taşır. `Sonuç` sütunu doldurulmadan hiçbir satır "çalışıyor" sayılmaz; kanıt (komut çıktısı, dosya:satır, oturum kaydı) olmadan iddia yazılmaz.

## Makinede durum (ölçülen)

- **ZCode:** etaplı masaüstü kurulumu; komut satırı aracı yoktur (`platformlar.md` ZCode satırı), oturumlar `~/.zcode/cli/db/db.sqlite` içinde `session`/`tool_usage`/`turn_usage` şemalarıyla tutulur. 2026-12-23 `olcum --platform zcode --gun 7`: 154 turn, 4579 model isteği; `mcp__fastsh__run` 1737, `mcp__fastsh__run_batch` 550, `mcp__context-mode__ctx_execute` 205, `Edit` 1284, `Bash` 1237 (hata sayılarıyla). Araç kullanımı canlı; ancak kancaların bu oturumlarda gerçekten ateşlendiği ve yeni kural bloğunun yansıması bu dosyadaki testlerle ayrıca doğrulanacaktır.
- **Antigravity:** `agy` CLI 1.6.1 PATH'te (`C:/Users/SP/AppData/Local/agy/bin/agy.exe`); `~/.gemini/config/{AGENTS.md,hooks.json,mcp_config.json}` mevcut; `dogrula --cevre` 9 MCP girdisini etkin raporluyor. 2026-12-23 `olcum --platform antigravity --gun 7`: 2 konuşma, 140 adım; `Read` 33, `mcp__fastsh__run` 12, `mcp__fastsh__run_batch` 10, `Edit` 8, `call_mcp_tool` 3 (iç MCP aracının adı metadata'dan çözülemiyor), `Bash` 5; `serena`/`trail`/`ripwire`/`context7`/`context-mode` adları metadata'da görünmüyor. Antigravity masaüstü/CLI davranışı `cli-alt-ajanlar` README'sindeki "Antigravity ve OpenCode tanımları ... bu makinede bu istemcilerle canlı denenmedi (`doğrulanmalı`)" notuyla aynı belirsizliği taşır.
- **Ortak düzeltmeler (repo):** Trail indeks tespiti `.trail/cache/.graph/wiring.json` (eski `graft/.graph/wiring.json`) olarak düzeltildi; `sarmala.mjs` ajan köprü aralığı dolunca `genelKopruPortlari` aralığına taşıyor; `olcum.mjs --kapanis` OpenCode 2.6.x oturumlarını (`session_v2`, `session_part`, `session_message`) ve `execute` içindeki Code Mode MCP çağrılarını ölçüyor; `01-yuklenecekler/arac-talimati.md` iki dile OpenCode Code Mode notunu ekliyor. Bu değişikliklerin ZCode/Antigravity kural dosyalarına yansıması `ajan-yaz.mjs uygula` ile yapıldı; oturumların yeni kural bloğunu görmesi için **yeni oturum** (veya `/reload`) gerekir.

## ZCode — test edilecek kesin olmayan maddeler

| # | Madde | Test / komut | Beklenen | Sonuç (kanıtla) |
| --- | --- | --- | --- | --- |
| Z1 | Kural bloğu güncel ve önek korunuyor | `node araclar/dogrula.mjs --cevre`; `~/.zcode/AGENTS.md` içinde `## Tool order (agents-tr)` ve `**OpenCode Code Mode note` var mı | Çıkış 0; önek `AGENTS-en.md` ile bayt eşit; yeni not kural bloğunda; eski `.trail` indeks metni yok | doğrulanmalı |
| Z2 | SessionStart talimat kancası yeni oturumda ateşleniyor | Yeni ZCode oturumu aç; bağlamda `## Bu oturum için hazırlık` ve `## Türkçe — köprü talimatı` görünüyor mu; ayrıca `printf '%s' '{"hook_event_name":"SessionStart","source":"startup"}' \| node ~/.agents/agents-tr/yerel/yerel-araclar.mjs --talimat` | Kanca bloğu gelir; talimat `.trail/cache/.graph/wiring.json` ifadesini taşır; çıkış 0 | doğrulanmalı |
| Z3 | PreToolUse düzen kapısı | Geçici projede (kod dosyası + `.git`) önce `yerel_durum`/`ripwire kod_ara` çağırmadan `Edit` ya da Serena sembolik düzenlemesi dene; sonra yapısal araç çağırıp tekrar dene | İlk düzenleme bir kez deny + yönlendirme; hazırlıktan sonra serbest; hook `~/.zcode/cli/config.json` `hooks.enabled: true` | doğrulanmalı |
| Z4 | Serena kancaları (`activate`, `remind`, `reset`, `cleanup`) | Yeni oturumda Serena `initial_instructions` → `activate_project`; düzenleme sonrası `get_diagnostics_for_file`; `node --check` ile kanca grupları | `Active language servers: typescript`; dört Serena kanca grubu `hooks.events` içinde; `remind` yalnız `Read\|Bash` eşleşiyor | doğrulanmalı |
| Z5 | Trail indeks tespiti | `C:\Users\SP\Downloads\win` gibi `.trail/cache/.graph/wiring.json` bulunan projede `yerel_durum` çağır (veya `node -e "import('file:///C:/Users/SP/.agents/agents-tr/yerel/yerel-cekirdek.mjs').then(m=>console.log(m.hazirlikOlc({dizin:'C:/Users/SP/Downloads/win'}).kanit.find(k=>k.ad==='trail')))"`) | `durum: indeksli`; yönlendirme 1. basamak Trail; MCP `trail` 6 araç listeliyor | doğrulanmalı |
| Z6 | `olcum.mjs --kapanis` ZCode oturumunu buluyor | ZCode oturumunda `node ~/.agents/agents-tr/olcum.mjs --kapanis --platform zcode` (veya `--oturum <id>`) | "oturum bulunamadı" değil; araç tablosu ve toplam satırı basılır; `fastsh`/`context-mode`/köprü sayıları `tool_usage` ile tutarlı | doğrulanmalı |
| Z7 | Stop kapanış denetçisi | `printf '%s' '{"hook_event_name":"Stop","toolCallCount":0}' \| node ~/.agents/agents-tr/kapanis-denetle.mjs` ve karmaşık turda gerçek Stop; `~/.zcode/cli/config.json` `Stop` grubu | Basit tur `allow`; uyumsuz karmaşık tur `block` + neden; `kapanis-denetle.mjs` kanca grubu etkin | doğrulanmalı |
| Z8 | context-mode ve fastsh kancaları | `~/.zcode/cli/config.json` içinde `hooks.events.PreToolUse/PostToolUse` matcher'ında `mcp__fastsh__.*` ve context-mode var mı; büyük çıktı üreten bir fastsh çağrısı sonrası `ctx_stats` | Eşleşme `mcp__fastsh__.*` kapsıyor; büyük çıktı indekslenir; `context-mode` MCP 9 araç | doğrulanmalı |
| Z9 | `fastsh.run_batch` bağımlı adımlar | Geçici dizinde `mcp__fastsh__run_batch` ile `cmds` (paralel) ve `jobs` + `after` (bağımlı) çağrılarını karşılaştır | `cmds` bağımsız işlerde yarışır; `jobs` + `after` sıralı çalışır; çıktı kaybı yok | doğrulanmalı |

## Antigravity — test edilecek kesin olmayan maddeler

| # | Madde | Test / komut | Beklenen | Sonuç (kanıtla) |
| --- | --- | --- | --- | --- |
| A1 | Kural dosyası ve MCP yapılandırması | `node araclar/dogrula.mjs --cevre`; `~/.gemini/AGENTS.md` öneki `AGENTS-en.md` ile eşit mi; `~/.gemini/config/mcp_config.json` 9 sunucu etkin mi | Çıkış 0; önek bayt eşit; 9 sunucu `disabled: false`, mutlak `command`, `timeoutSeconds` | doğrulanmalı |
| A2 | Antigravity oturumunda kural enjeksiyonu | Antigravity (masaüstü ya da `agy`) oturumunda bu dosyayı okuyup `## Tool order (agents-tr)` ve `OpenCode Code Mode note` bölümünü özetle | Kural bloğu modele ulaşır; ajan `yerel_durum` ile başlar; notun yalnız OpenCode'a özgü olduğunu ayırt eder | doğrulanmalı |
| A3 | Stop kapanış kancası | `node ~/.agents/agents-tr/kapanis-denetle.mjs` için `printf '%s' '{"hookEventName":"Stop","executionNum":0}'` ve `executionNum: 10` uyumsuz örnek; `~/.gemini/config/hooks.json` `agents-tr-kapanis.Stop` | 0 → `allow`; karmaşık uyumsuz → `continue` + neden; masaüstü/CLI gerçek tur sonunda kanca çalışıyor | doğrulanmalı |
| A4 | `fastsh-enforce` ve MCP el sıkışması | `~/.gemini/config/hooks.json` `fastsh-enforce` var mı; Antigravity oturumunda `call_mcp_tool` / `mcp_fastsh_run` ile `echo` ve `run_batch` çağır; `node araclar/dogrula.mjs --canli` | Kanca `run_command` eşleşmesi etkin; fastsh/yerel-araclar/serena/trail/context7/context-mode araçları erişilebilir | doğrulanmalı |
| A5 | Trail / Serena / ripwire kullanımı | `C:\Users\SP\Downloads\win` (Trail indeksli) ve `C:\01-github\agents-tr` (Serena projeli) oturumlarında `yerel_durum`, `trail_repo_map`, `initial_instructions` → `activate_project`, `ripwire kod_ara` çağır | Trail indeksli repoda 6 araç; Serena `Active language servers: typescript`; ripwire köprüsü çalışır; sonuçlar `olcum` vb. kanıtla | doğrulanmalı |
| A6 | `olcum.mjs --kapanis` Antigravity'de | `node ~/.agents/agents-tr/olcum.mjs --kapanis --platform antigravity` ve `--platform opencode` karşılaştır | **Açık madde:** `--kapanis` şu anda ZCode + OpenCode destekliyor; Antigravity konuşma DB'sinde `directory/title/time_updated` ve tur/oturum seçimi yok (yalnız `steps`/`trajectory_*`); Antigravity için ayrı tasarım/test gerekir | doğrulanmalı |
| A7 | Chrome köprü aralığı taşması | Dört eski/paralel köprü süreci varken yeni Antigravity oturumu `chrome-devtools` çağır; `node ~/.agents/agents-tr/tarayici/tarayici.mjs durum` | Ajan aralığı (9240-9243) doluysa genel aralığa (9248-9260) taşar; `Köprü için boş port kalmadı` hatası oluşmaz | doğrulanmalı |

## Oturumlara yapıştırılacak istem

**ZCode oturumu (kopyala-yapıştır):**

```text
Bu repodaki `docs/zcode-antigravity-dogrulama.md` dosyasını oku ve yalnız "ZCode — test edilecek kesin olmayan maddeler" tablosundaki Z1–Z9 testlerini kendi oturumunda çalıştır. Varsayım yapma; her satır için komut/çıktı ya da dosya:satır kanıtı topla. Sonuçları aynı dosyadaki tabloya `Sonuç (kanıtla)` sütununa tarih ve kanıtla işle. Başarısız ya da eksik madde varsa kök nedenini bul, yalnız ilgili dosyayı/ayarı kendi oturumunda düzelt ve neyi değiştirdiğini kanıtıyla yaz; kullanıcı sırlarını okuma/yazma, commit/push yapma. Bir araç yoksa düşüş ilkesini uygula ve sapma olarak raporla.
```

**Antigravity oturumu (kopyala-yapıştır):**

```text
Bu repodaki `docs/zcode-antigravity-dogrulama.md` dosyasını oku ve yalnız "Antigravity — test edilecek kesin olmayan maddeler" tablosundaki A1–A7 testlerini kendi oturumunda çalıştır. Varsayım yapma; her satır için komut/çıktı ya da dosya:satır kanıtı topla. Sonuçları aynı dosyadaki tabloya `Sonuç (kanıtla)` sütununa tarih ve kanıtla işle. Başarısız ya da eksik madde varsa kök nedenini bul, yalnız ilgili dosyayı/ayarı kendi oturumunda düzelt ve neyi değiştirdiğini kanıtıyla yaz; kullanıcı sırlarını okuma/yazma, commit/push yapma. Bir araç yoksa düşüş ilkesini uygula ve sapma olarak raporla.
```

## Sonuçlar

| Platform | Madde | Tarih | Sonuç | Kanıt |
| --- | --- | --- | --- | --- |
| ZCode | Z1–Z9 | — | doğrulanmalı | — |
| Antigravity | A1–A7 | — | doğrulanmalı | — |
