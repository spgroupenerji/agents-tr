---
description: "Ajan platformları ve araçlar için resmî dokümantasyon bağlantıları (insan referansı)."
version: "v202701020129"
---

# Dokümantasyon

Kurulum protokolü önce platformun güncel kurulum becerisine başvurur; o yetmezse bu dizindeki resmî doküman bağlantılarından ilgili olanı okur. Bu dizin insan referansıdır; kurulmaz, ajan paketine dâhil edilmez. Platformlar için Context7 kimlikleri (platformlar.md'de tanımlı olanlar) `platformlar.md` içindedir.

## 1. Filo Platformları

- https://deepseek-harness.github.io/deepseek-harness/llms.txt - DeepSeek Harness'in ajan dosya dizini; tüm resmî dokümana buradan ulaşılır.
- https://deepseek-harness.github.io/deepseek-harness/en/guide/mcp-memory - DSH'te MCP istemcisi kurulumu: `@deepseek-ai/dsh-mcp-client` eklentisi ve kalıcı `cordis.patch.yml` katmanı.
- https://deepseek-harness.github.io/deepseek-harness/en/reference/subsystems/skills - DSH beceri alt sistemi: beceri dizinleri ve keşif sırası.
- https://deepseek-harness.github.io/deepseek-harness/en/reference/subsystems/system-prompt - DSH sistem promptunun `persona-prefix`/`persona-suffix` slotlarıyla biçimlenmesi.
- https://github.com/deepseek-ai/deepseek-harness - DSH kaynak reposu ve kurulum özeti.
- https://zcode.z.ai/en/docs/agents - ZCode'un okuduğu kural dosyaları: kullanıcı ve çalışma alanı `AGENTS.md`.
- https://zcode.z.ai/en/docs/skill - ZCode beceri dizinleri ve beceri yükleme kuralı.
- https://zcode.z.ai/en/docs/mcp-services - ZCode MCP yapılandırması (`~/.zcode/cli/config.json` içinde `mcp.servers`).
- https://zcode.z.ai/en/docs/install - ZCode masaüstü yükleyicisi (macOS, Windows, Linux).
- https://zcode.z.ai/en/docs/plugin - ZCode eklenti pazarı.
- https://zcode.z.ai/en/docs/welcome - ZCode dokümantasyonuna giriş.
- https://antigravity.google/llms.txt - Google Antigravity'nin ajan dosya dizini.
- https://antigravity.google/docs/rules/ - Antigravity kural dosyaları: global ve çalışma alanı `AGENTS.md`, `GEMINI.md`, kural dizini.
- https://antigravity.google/docs/skills/ - Antigravity beceri dizinleri (IDE ve CLI).
- https://antigravity.google/docs/mcp/ - Antigravity MCP yapılandırması (`mcp_config.json`).
- https://antigravity.google/docs/cli/troubleshooting/ - Antigravity CLI (`agy`) kurulumu ve sorun giderme.
- https://antigravity.google/docs/home/ - Antigravity dokümantasyonuna giriş.
- https://opencode.ai/docs/llms.txt - OpenCode'un ajan dosya dizini.
- https://opencode.ai/docs/instructions/ - OpenCode kural dosyaları: `AGENTS.md` hiyerarşisi.
- https://opencode.ai/docs/skills/ - OpenCode beceri dizinleri.
- https://opencode.ai/docs/mcp-servers/ - OpenCode MCP yapılandırması.
- https://opencode.ai/docs/config/ - OpenCode yapılandırma dosyası ve şeması.
- https://opencode.ai/docs/tr/ - OpenCode dokümantasyonu (Türkçe).

## 2. Çekirdek Araçların Resmî Dokümanı

- https://github.com/ChromeDevTools/chrome-devtools-mcp - Chrome DevTools CLI + beceriler: `chrome-devtools start` bayrakları (`--browserUrl`, `--performanceCrux=false`, `--usageStatistics=false`), araç/komut listesi, bellek ve performans becerileri.
- https://github.com/vercel-labs/agent-browser - agent-browser CLI: `--cdp`, oturum, `snapshot`/`@e` referansları, `vitals`, `trace`/`profiler`, `console`/`errors`, güncelleme ve yapılandırma.
- https://developer.chrome.com/blog/remote-debugging-port - Chrome'un uzaktan hata ayıklama kuralları: kişisel Chrome'un varsayılan profilinde port yoluyla hata ayıklama Chrome 136'dan itibaren kapalı, Chrome for Testing eski davranışı korur.
- https://modelcontextprotocol.io/docs/2026-07-28/tools/debugging - MCP hata ayıklama kılavuzu: stdio sunucuları ortam değişkenlerinin yalnız sınırlı bir alt kümesini alır, `command` için mutlak yol önerilir.
- https://github.com/trailhq/Trail-Code - Trail-Code: kurulum bayrakları, MCP sunucusu, CLI komutları, learning biçimi.
- https://github.com/redhat-et/ripwire - ripwire: kurulum, beceri yükleyici, platform varlıkları.
- https://github.com/oraios/serena - Serena: MCP istemci yapılandırması, YAML araç seçimi.
- https://github.com/mksglu/context-mode - context-mode: kurulum ve `server` alt komutu.
- https://github.com/upstash/context7 - Context7: MCP sunucusu ve sürüm duyarlı sorgulama.

## 3. Diğer Ajan ve CLI Dokümantasyonu

- https://code.visualstudio.com/docs/agent-customization/custom-instructions - VS Code'da özel talimatlarla yapay zekâ yanıtlarını proje standartlarına ve geliştirme alışkanlıklarına uydurma rehberi.
- https://docs.qoder.com/user-guide/rules - Qoder'ın kural (Rules) dokümantasyonu; proje kurallarını ajan davranışına bağlama.
- https://intl.cloud.tencent.com/document/product/1316/84487 - Tencent WorkBuddy kurumsal ürün dokümantasyonuna giriş; ürün genel bakışı, avantajlar ve faturalama başlıkları.
- https://docs.cline.bot/cline-overview - Cline'ın dosya okuma, kod yazma ve komut çalıştırma yeteneklerini onay akışıyla anlatan genel bakış.
- https://learn.chatgpt.com/docs/agent-configuration/agents-md - OpenAI Codex için `AGENTS.md` ile projeye özel talimat ve bağlam verme rehberi.
- https://geminicli.com/docs/cli/gemini-md/ - Gemini CLI'da `GEMINI.md` dosyalarıyla bağlam sağlama rehberi; ücretsiz katman 18 Haziran 2026'da Antigravity CLI'ye devredildi (sayfa notu).

## 4. Kodlama Ajanı CLI'leri — Başsız Kullanım ve İkinci Görüş

Kullanım amacı: `04-cli-alt-ajanlar/` (makinede kurulu kodlama ajanı CLI'lerine normal ajan olarak görev devri; ana ajan `calistir` komutunu doğrudan çalıştırır, tek `cli-alt-ajan` becerisi kurulur; host alt ajanı açılmaz). Satırlar 2026-12-19'da resmî sayfalardan okunarak yazıldı; doğrulanamayan noktalar `doğrulanmalı` etiketiyle belirtilir. `04-cli-alt-ajanlar/README.md` kaynak numaraları bu bölümdeki köşeli numaralardır.

- [1] https://antigravity.google/docs/cli/headless/ - Antigravity CLI başsız mod: `agy -p "<istek>"` ile tek istek; `--output-format text|json|stream-json`, `--input-format text|stream-json`, `--json-schema`, `--print-timeout <süre>`; başsız modda onay alınamayan araç eylemi **soft-denied** (koşu sürer, çıkış 0 olur, stderr'de bildirim verilir); JSON zarfı `conversation_id`, `status` (`SUCCESS`/`ERROR`/`CANCELED`/`INTERRUPTED`/`INVALID`/`WAITING`/`RUNNING`), `response`, `error` (yalnız hatada); CI örneği.
- [2] https://antigravity.google/docs/cli/reference/ - Antigravity CLI bayrak referansı: `-p`/`--print`/`--prompt`, `--mode accept-edits|auto|plan`, `--model`, `--effort low…max`, `--agent`, `-c`/`--continue`, `--conversation`, `--dangerously-skip-permissions`, `--sandbox`, `--settings`; alt komutlar `agy models`, `agy agents`, `agy mcp`.
- [3] https://github.com/google-antigravity/antigravity-cli - Antigravity CLI resmî reposu: komut `agy`; kurulum betikleri (macOS/Linux, Windows PowerShell, CMD); kimlik doğrulama sistem anahtar zinciri, yoksa Google oturumu; etkileşim verisi paylaşımı (ayarlardan kapatılabilir).
- https://antigravity.google/docs/subagents/ - Antigravity alt ajanları: özel alt ajan Markdown + YAML önyüz; keşif yolları `.agents/agents/<ad>.md` (veya `<ad>/agent.md`, çalışma alanı) ve `~/.gemini/config/agents/<ad>.md` (veya `<ad>/agent.md`, makine); önyüz zorunlu `name`, `description`, isteğe bağlı `tools`.
- https://antigravity.google/docs/workspace-trust/ - Antigravity App çalışma alanı güveni (Workspace trust) ayarları (CLI ayrı başlangıç güven istemi kullanır); başsız koşuda ilk kullanım onayının davranışı `doğrulanmalı`.
- [4] https://opencode.ai/docs/cli/ - OpenCode CLI giriş: `opencode <dizin>`; Automation bölümü `opencode run "<istek>"` (etkileşimsiz; betik ve CI); paylaşılan arka plan servisi, `--standalone`, `--server <url>`.
- [5] https://opencode.ai/v1/docs/cli/ - OpenCode CLI bayrak referansı (V1 dokümanı): `opencode run [message..]`, `--agent`, `--model`, `--format default|json` (ham JSON olayları), `--continue`, `--session`, `--fork`, `--file`, `--dir`, `--attach`, `--variant`, `--auto` (açıkça reddedilmeyen izinleri otomatik onaylar); `opencode serve` (`--port`, `--hostname`, `--cors`).
- [6] https://opencode.ai/v1/docs/agents/ - OpenCode ajanları: yerleşik `plan` (plan dosyaları hariç değişikliksiz; `bash` kısıtlı değil), `build`, `general`, `explore` (salt okunur); özel ajan Markdown dosyaları `~/.config/opencode/agents/<ad>.md` (global) ve `.opencode/agents/` (proje); önyüz `description` (zorunlu), `mode: primary|subagent|all` (varsayılan `all`), `permission`; `opencode agent create`, `opencode agent list`.
- [7] https://registry.npmjs.org/@qoder-ai/qodercli/latest - Qoder CLI npm kayıt defteri (`@qoder-ai/qodercli`, 1.2.1; Node ≥ 20.18.1; komutlar `qodercli` ve `qoder`): `qodercli -p "<istek>"` etkileşimsiz mod, `-m <model>`, `--list-models`; kimlik doğrulama `qodercli login` ya da `QODER_PERSONAL_ACCESS_TOKEN`, `NO_BROWSER=1`; `--yolo` ve `--output-format` bu kayıtta geçmiyor (`doğrulanmalı`).
- https://docs.qoder.com/cli/overview - Qoder CLI genel bakış (resmî site): yerleşik araçlar, MCP, izin tabanlı onay akışı ve çalışma modları (Interactive, Plan, Goal, Scheduled Task, `/loop`, Headless).
- [8] https://docs.cline.bot/usage/cli-overview - Cline CLI genel bakış: başsız mod `--json`, stdin borusu ya da çıktı yönlendirmesiyle tetiklenir; `cline --auto-approve true "<görev>"`; `-p` plan modu; kurulum `npm i -g cline`, kimlik doğrulama `cline auth`.
- [9] https://docs.cline.bot/cli/cli-reference - Cline CLI komut referansı: `cline [prompt]` (varsayılan yolo modu; `--auto-approve false` ile act modu), `--json` (satır satır JSON; sonucun `run_result.text` alanı), `-c`/`--cwd`, `-m`/`--model`, `-P`/`--provider`, `-s`/`--system`, `-t`/`--timeout`, `--id <oturum>`, `--acp`; komut engelleme listesi yok (`PreToolUse` kancasıyla engellenir).
- https://developers.openai.com/codex/noninteractive - Codex CLI etkileşimsiz mod: `codex exec "<istek>"` (betik ve CI); varsayılan salt okunur sanal alan, düzenleme için `--sandbox workspace-write`; `--full-auto` artık desteklenmiyor; `--json` (JSON Lines olayları: `thread.started`, `turn.started`, `turn.completed`, `turn.failed`, `item.*`, `error`); `--trust` (güvenilen proje kaydı).
- https://developers.openai.com/codex/subagents - Codex alt ajanları: özel ajan TOML dosyaları `~/.codex/agents/` (kişisel) ya da `.codex/agents/` (proje); zorunlu alanlar `name`, `description`, `developer_instructions`; üst ajanın izinlerini, sağlayıcısını ve MCP sunucularını miras alır; yerleşik `explorer` okuma ağırlıklı keşif ajanı.
- https://developers.openai.com/codex/mcp - Codex MCP bağlantısı: araç ve bilgi kaynaklarını MCP ile bağlama (web, masaüstü, CLI ve IDE kurulum seçenekleri).
- https://developers.openai.com/codex/cli - Codex CLI giriş sayfası.
- [10] https://zcode.z.ai/en/docs/subagents - ZCode alt ajanları: kullanıcı düzeyi tanım dosyaları, `name`/`description` ön yüzü ve alt ajan keşfi (host alt ajanı bu araçta kullanılmaz; kaynak yalnız karşılaştırma ve kök neden kanıtıdır).
