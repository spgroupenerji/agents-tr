---
description: "Ajan platformları ve kurulumda başvurulan araçlar için resmî dokümantasyon bağlantıları."
version: "v202611280400"
---

# Dokümantasyon

> Sade bağlantı listesi: [linkler.md](linkler.md)

Kurulum protokolü sırasıyla platformun güncel kurulum becerisine, sonra bu dizindeki resmî dokümanlara başvurur. Filo platformları için Context7 kimlikleri `platformlar.md` içindedir.

## 1. Filo Platformları

- https://deepseek-harness.github.io/deepseek-harness/llms.txt - DeepSeek Harness'in ajan dosya dizini; tüm resmî dokümana buradan ulaşılır.
- https://deepseek-harness.github.io/deepseek-harness/en/guide/mcp-memory - DSH'te MCP istemcisi kurulumu: `@deepseek-ai/dsh-mcp-client` eklentisi ve kalıcı `cordis.patch.yml` katmanı.
- https://deepseek-harness.github.io/deepseek-harness/en/reference/subsystems/skills - DSH beceri alt sistemi: beceri dizinleri ve keşif sırası.
- https://deepseek-harness.github.io/deepseek-harness/en/reference/subsystems/system-prompt - DSH sistem promptunun `persona-prefix`/`persona-suffix` slotlarıyla biçimlenmesi.
- https://github.com/deepseek-ai/deepseek-harness - DSH kaynak deposu ve kurulum özeti.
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

- https://github.com/ChromeDevTools/chrome-devtools-mcp - Chrome DevTools MCP: bayraklar (`--browserUrl`, `--slim`, `--no-usage-statistics`), araç listesi, istemci yapılandırmaları.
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
