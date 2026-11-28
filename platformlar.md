---
description: "Desteklenen ajan platformlarının global kural, skill ve MCP kurulum matrisi."
version: "v202611280400"
---

# Platform Matrisi

Kurulum protokolü bu tabloyu okur. Varsayılan olarak ajan yalnız **kendi çalıştığı platformu** hedef alır; kullanıcı açıkça bilgisayardaki tüm kurulu ajanlar/araçlar için kurulum istemişse makinede **gerçekten kurulu olan** platformlar doğrulanıp yalnız onlar hedeflenir (kurulu olmayan platformlar, ör. Claude Code yoksa `.claude/` dizini oluşturulmaz). Ajan hedef platform için `AGENTS-en.md` içeriğini (`AGENTS-tr.md`'nin birebir İngilizce çevirisi) **Global kural dosyası** sütunundaki tam yola yazar, katalog yeteneklerini **Skill dizini** altına kurar, **MCP yapılandırması** dosyasına sunucu satırlarını ekler ve Aşama 4'te kütüphane, site ve veri bağlantılarını **Kaynak indeksi hedefi** yolunda toplar. `doğrulanmalı` etiketli hücre, yolun resmî belgeyle değil yalnız bu makinenin yerel izleriyle doğrulandığını söyler; protokol o hücreyi kullanmadan önce platformun kendi kurulum becerisini (`skill`), yetmezse güncel resmî belgesini okur. Tabloda `<ad>` kurulacak yeteneğin dizin adı, `<sunucu>` ve `<araç>` ise MCP sunucusu ile aracının adıdır.

| Platform | Tespit işareti | Global kural dosyası | Skill dizini | MCP yapılandırması | Kaynak indeksi hedefi | Doğrulama |
| --- | --- | --- | --- | --- | --- | --- |
| DeepSeek Harness | `DSH_HOME` ortam değişkeni ya da `%USERPROFILE%\.dsh\AGENTS.md` dosyası; `dsh` komutu; Web UI oturumunda `DSH_WEB_URL` | `%USERPROFILE%\.dsh\AGENTS.md` (`DSH_HOME` doluysa `<DSH_HOME>\AGENTS.md`) — doğrulanmalı: resmî kullanıcı dokümanında `AGENTS.md` kural mekanizması bulunamadı; sistem promptu `persona-prefix`/`persona-suffix` slotlarıyla biçimleniyor | `%USERPROFILE%\.dsh\skills\<ad>\SKILL.md` | `%USERPROFILE%\.dsh\cordis.patch.yml` — global Cordis katmanı, satır başına `@deepseek-ai/dsh-mcp-client` eklentisi (`serverName`, `transport`, `command`, `args`, `env`) | `skill: agents-tr-kaynaklar` → `%USERPROFILE%\.dsh\skills\agents-tr-kaynaklar\SKILL.md` | `Test-Path "$env:USERPROFILE\.dsh\AGENTS.md"`; `dsh --version`; MCP araçları `mcp__<sunucu>__<araç>` adıyla görünür |
| ZCode | `%USERPROFILE%\.zcode\AGENTS.md` ya da `%USERPROFILE%\.zcode\cli\config.json` (masaüstü yükleyiciyle kurulur; komut satırı kurulumu ve `zcode` komutu yoktur) | `%USERPROFILE%\.zcode\AGENTS.md` (kullanıcı global talimatı; çalışma alanı `AGENTS.md` dosyasından önce eklenir) | `%USERPROFILE%\.zcode\skills\<ad>\SKILL.md` | `%USERPROFILE%\.zcode\cli\config.json` (ayrıca `%USERPROFILE%\.agents\mcp.json` ve çalışma alanı `.zcode\config.json` okunur) | `skill: agents-tr-kaynaklar` → `%USERPROFILE%\.zcode\skills\agents-tr-kaynaklar\SKILL.md` | `Test-Path "$env:USERPROFILE\.zcode\cli\config.json"` |
| Google Antigravity | `%LOCALAPPDATA%\Programs\antigravity` ya da `%APPDATA%\Antigravity` dizini; `%USERPROFILE%\.gemini\antigravity`, `.gemini\antigravity-cli` veya `.gemini\antigravity-ide`; `agy` komutu (CLI adı `agy`'dur, `antigravity` değil) | `%USERPROFILE%\.gemini\AGENTS.md` (eşdeğerleri `%USERPROFILE%\.gemini\config\AGENTS.md` ve `%USERPROFILE%\.gemini\GEMINI.md`) | `%USERPROFILE%\.gemini\config\skills\<ad>\SKILL.md`; CLI ayrıca `%USERPROFILE%\.gemini\skills` ve `%USERPROFILE%\.gemini\antigravity-cli\skills` okur | `%USERPROFILE%\.gemini\config\mcp_config.json` — `mcpServers` haritası; yerel sunucu `command`, uzak sunucu `serverUrl` | `kural dizini: agents-tr-kaynaklar.md` → `%USERPROFILE%\.gemini\config\rules\agents-tr-kaynaklar.md` (frontmatter `trigger` zorunlu) | `Test-Path "$env:USERPROFILE\.gemini\config\mcp_config.json"`; `agy --version` |
| OpenCode | `%USERPROFILE%\.config\opencode\opencode.jsonc`; `opencode` komutu; `%USERPROFILE%\.opencode` yalnız çalışma zamanı önbelleğidir, tek başına işaret sayılmaz | `%USERPROFILE%\.config\opencode\AGENTS.md` | `%USERPROFILE%\.config\opencode\skills\<ad>\SKILL.md` (geri düşüş: `%USERPROFILE%\.claude\skills`, `%USERPROFILE%\.agents\skills`) | `%USERPROFILE%\.config\opencode\opencode.json` veya `opencode.jsonc` içindeki kök `mcp` nesnesi (`type: "local"` / `"remote"`) | `skill: agents-tr-kaynaklar` → `%USERPROFILE%\.config\opencode\skills\agents-tr-kaynaklar\SKILL.md` | `opencode --version`; `Select-String -Path "$env:USERPROFILE\.config\opencode\opencode.jsonc" -Pattern '"mcp"'` |
| VS Code (Copilot) | `code` komutu; `%USERPROFILE%\.vscode\extensions` altında Copilot eklentisi; `%APPDATA%\Code\User\settings.json` | `%USERPROFILE%\.copilot\instructions\AGENTS.md` (kullanıcı talimat klasörü; çalışma alanında `AGENTS.md` veya `.github\copilot-instructions.md`) | `%USERPROFILE%\.copilot\skills\<ad>\SKILL.md` (çalışma alanı: `.github\skills`, `.claude\skills`, `.agents\skills`) | `%APPDATA%\Code\User\mcp.json` — `servers` nesnesi; Komut Paleti → `MCP: Add Server` → Global → Copilot Global | `kural dizini: agents-tr-kaynaklar.md` → `%USERPROFILE%\.copilot\instructions\agents-tr-kaynaklar.md` | `code --list-extensions` çıktısında `copilot`; `Test-Path "$env:APPDATA\Code\User\mcp.json"` |
| Qoder | `%USERPROFILE%\.qoder\settings.json` ve `%USERPROFILE%\.qoder\rules`; Qoder IDE | `%USERPROFILE%\.qoder\rules\AGENTS.md` — doğrulanmalı (resmî Rules sayfası yalnız proje kapsamındaki `.qoder\rules` dizinini belgeliyor; kullanıcı düzeyi yol bu makinenin yerel izinden geliyor) | `%USERPROFILE%\.qoder\skills\<ad>\SKILL.md` (proje düzeyi `.qoder\skills` önceliklidir) | `%USERPROFILE%\.qoder\settings.json` (`qoder mcp add -s user playwright -- npx -y @playwright/mcp@latest`); proje düzeyi `.qoder\settings.local.json` ve `.mcp.json` | `skill: agents-tr-kaynaklar` → `%USERPROFILE%\.qoder\skills\agents-tr-kaynaklar\SKILL.md` | `Test-Path "$env:USERPROFILE\.qoder\settings.json"`; `qoder mcp list` |
| Tencent WorkBuddy | `%USERPROFILE%\.codebuddy\CODEBUDDY.md` ve `%USERPROFILE%\.codebuddy\skills`; `codebuddy` komutu | `%USERPROFILE%\.codebuddy\CODEBUDDY.md` — doğrulanmalı (Tencent WorkBuddy Enterprise belgeleri tarayıcıda render ediliyor, kural dosyası sayfası alınamadı; yol yalnız yerel gözlem) | `%USERPROFILE%\.codebuddy\skills\<ad>\SKILL.md` — doğrulanmalı (aynı nedenle resmî belgeyle eşleşmedi) | doğrulanmalı — `%USERPROFILE%\.codebuddy` altında MCP yapılandırma dosyası bulunamadı, resmî belge erişilemedi | `skill: agents-tr-kaynaklar` → `%USERPROFILE%\.codebuddy\skills\agents-tr-kaynaklar\SKILL.md` — doğrulanmalı | `Test-Path "$env:USERPROFILE\.codebuddy\CODEBUDDY.md"`; `codebuddy --version` |
| Cline | `%USERPROFILE%\.cline\rules`; `cline` komutu; VS Code Cline eklentisi | `%USERPROFILE%\.cline\rules\AGENTS.md` (ek okuma: `%USERPROFILE%\Documents\Cline\Rules` ve `%USERPROFILE%\.agents\AGENTS.md`) | `%USERPROFILE%\.cline\skills\<ad>\SKILL.md` | `%USERPROFILE%\.cline\cline_mcp_settings.json` | `kural dizini: agents-tr-kaynaklar.md` → `%USERPROFILE%\.cline\rules\agents-tr-kaynaklar.md` | `cline --version`; `Test-Path "$env:USERPROFILE\.cline\cline_mcp_settings.json"` |
| ChatGPT/Codex | `%USERPROFILE%\.codex\config.toml`; `CODEX_HOME` ortam değişkeni; `codex` komutu | `%USERPROFILE%\.codex\AGENTS.override.md` varsa o, yoksa `%USERPROFILE%\.codex\AGENTS.md` (dosya yoksa `AGENTS.md` adıyla oluşturulur) | `%USERPROFILE%\.agents\skills\<ad>\SKILL.md` (resmî kullanıcı kapsamı); bu makinede ayrıca `%USERPROFILE%\.codex\skills` bulunur | `%USERPROFILE%\.codex\config.toml` içinde `[mcp_servers.<id>]` tablosu (`command`, `args`, `env`, `url`) | `skill: agents-tr-kaynaklar` → `%USERPROFILE%\.agents\skills\agents-tr-kaynaklar\SKILL.md` | `Test-Path "$env:USERPROFILE\.codex\config.toml"`; `codex --version` |
| Gemini CLI | `%USERPROFILE%\.gemini\settings.json` ve `gemini` komutu; `%USERPROFILE%\.gemini\antigravity*` dizini varsa platform Antigravity'dir | `%USERPROFILE%\.gemini\GEMINI.md` | `%USERPROFILE%\.gemini\skills\<ad>\SKILL.md` (eşdeğer: `%USERPROFILE%\.agents\skills`) | `%USERPROFILE%\.gemini\settings.json` içinde `mcpServers` (sunucu tanımları) ve `mcp` (genel ayarlar) nesneleri | `skill: agents-tr-kaynaklar` → `%USERPROFILE%\.gemini\skills\agents-tr-kaynaklar\SKILL.md` | `Test-Path "$env:USERPROFILE\.gemini\settings.json"`; `gemini --version` |

## Platform algılama sırası

Aşağıdaki işaretler makinede **hangi platformların kurulu olduğunu** gösterir; sıra, aynı dizini paylaşan platformlarda (Antigravity ile Gemini CLI) yanlış eşleşmeyi önlemek için tanımlanmıştır. **Aktif platform** (ajanın kendisinin çalıştığı platform) bu işaretlerden değil, ajanın kendi çalışma bağlamından belirlenir; bir dizinin varlığı tek başına platformun kurulu ya da etkin olduğu anlamına gelmez.

1. **DeepSeek Harness** — `DSH_HOME` ortam değişkeni dolu ya da `%USERPROFILE%\.dsh\AGENTS.md` var. `DSH_*` değişkenlerinin varlığı tek başına yeterlidir.
2. **ZCode** — `%USERPROFILE%\.zcode\AGENTS.md` var ya da `%USERPROFILE%\.zcode\cli\config.json` var.
3. **Google Antigravity** — `%USERPROFILE%\.gemini\antigravity`, `%USERPROFILE%\.gemini\antigravity-cli` veya `%USERPROFILE%\.gemini\antigravity-ide` dizinlerinden biri var; ya da `%LOCALAPPDATA%\Programs\antigravity`, `%LOCALAPPDATA%\Programs\Antigravity IDE`, `%APPDATA%\Antigravity` bulunuyor.
4. **Gemini CLI** — `%USERPROFILE%\.gemini\settings.json` var ve 3. adımdaki Antigravity izleri yok; `gemini` komutu da bulunabilir.
5. **OpenCode** — `%USERPROFILE%\.config\opencode\opencode.json` veya `opencode.jsonc` var; `opencode` komutu.
6. **VS Code (Copilot)** — `%APPDATA%\Code\User\settings.json` var, `code` komutu var ve Copilot eklentisi kurulu.
7. **Qoder** — `%USERPROFILE%\.qoder\settings.json` var.
8. **Tencent WorkBuddy** — `%USERPROFILE%\.codebuddy\CODEBUDDY.md` var.
9. **Cline** — `%USERPROFILE%\.cline\rules` var ya da `cline` komutu var.
10. **ChatGPT/Codex** — `CODEX_HOME` ortam değişkeni dolu ya da `%USERPROFILE%\.codex\config.toml` var.

Hiçbir işaret eşleşmezse protokol kullanıcıdan platform adını ister; cevap yoksa kurulum yapmaz. Birden çok işaret aynı anda doğruysa (örneğin DSH ile VS Code birlikte kurulu):

- **Varsayılan (yalnız kendi platformu):** Kullanıcı açıkça "bilgisayardaki tüm kurulu ajan/araçlar için kur" demedikçe ajan yalnızca **kendi çalıştığı aktif platformu** seçer; diğer platformların dizin ve yapılandırmalarına dokunmaz. Aktif platform ortamdan ayırt edilemiyorsa kullanıcıya tek soru sorar; cevap yoksa durur.
- **Çoklu platform istendiğinde:** Ajan önce makinede **gerçekten kurulu olan** platformları doğrular (yapılandırma dizini + kurulu komut/uzantı varlığı; yalnızca tek bir kalıntı dizin tek başına kurulum gerekçesi sayılmaz) ve yalnız kurulu platformlara kurulum yapar. Bilgisayarda kurulu olmayan platformlar (ör. Claude Code kurulu değilken Claude eklentileri veya `.claude/` dizini) kesinlikle kurulmaz ve oluşturulmaz.

Paylaşılan okuma yolları: `%USERPROFILE%\.agents\skills` (OpenCode, Cline, Codex, Gemini CLI ve VS Code okur), `%USERPROFILE%\.claude\skills` (OpenCode ve VS Code geri düşüş olarak okur), `%USERPROFILE%\.gemini` (Antigravity ile Gemini CLI ortak kök). Kurulu olmayan Claude Code için `%USERPROFILE%\.claude\skills` dizini kendiliğinden açılmaz; çoklu/ortak becerilerde aktif veya kurulu platformun kendi skill dizini (veya `%USERPROFILE%\.agents\skills`) kullanılır. Her platformun kendi dizinine kurmak platform bazlı izolasyon sağlar.

## Unix eşlemesi

Tablodaki yollar Windows biçimindedir; macOS ve Linux'ta kökler şöyle çözülür:

| Windows | macOS / Linux |
| --- | --- |
| `%USERPROFILE%` | `$HOME` (DSH yolu için `DSH_HOME` doluysa o) |
| `%APPDATA%` | Linux `$XDG_CONFIG_HOME` (genelde `$HOME/.config`); macOS `$HOME/Library/Application Support` |
| `%LOCALAPPDATA%` | kullanıcı verisi için Linux `$XDG_DATA_HOME` (genelde `$HOME/.local/share`), macOS `$HOME/Library/Application Support`; program kurulum dizinleri için Linux `/usr`, `/usr/local`, `/opt`, `$HOME/.local/bin`, macOS `/Applications` |
| Chrome for Testing varsayılan profili (ayarlanan Chrome'un kendi profili) | Windows `%LOCALAPPDATA%\Google\Chrome for Testing\User Data`; macOS `~/Library/Application Support/Google/Chrome for Testing`; Linux `~/.config/google-chrome-for-testing` |
| Krita Python eklenti dizini | Windows `%APPDATA%\krita\pykrita`; macOS `~/Library/Application Support/krita/pykrita`; Linux `~/.local/share/krita/pykrita` |
| VS Code kullanıcı ayarları | Windows `%APPDATA%\Code\User`; macOS `~/Library/Application Support/Code/User`; Linux `~/.config/Code/User` |

Doğrulama komutları: `Test-Path` → `test -f`, `Select-String` → `grep -q`, `Get-FileHash -Algorithm SHA256` → `shasum -a 256` (macOS) veya `sha256sum` (Linux). Antigravity'nin macOS/Linux kurulum dizini `/Applications/Antigravity.app` veya dağıtıma bağlıdır; doğrulanmalı.

## Resmî doküman ve Context7 kimlikleri

Kurulum sırasında "platformun güncel kurulum becerisi" bulunamazsa sıra buradaki resmî dokümanlara gelir. Context7'de sürüm duyarlı sorgu `query-docs` aracının `version` parametresiyle yapılır.

| Platform | Context7 kimlikleri | Ajan belgesi | Kural · beceri · MCP sayfaları |
| --- | --- | --- | --- |
| DeepSeek Harness | `/deepseek-ai/deepseek-harness` | `https://deepseek-harness.github.io/deepseek-harness/llms.txt` | [MCP](https://deepseek-harness.github.io/deepseek-harness/en/guide/mcp-memory) · [beceriler](https://deepseek-harness.github.io/deepseek-harness/en/reference/subsystems/skills) · [sistem promptu](https://deepseek-harness.github.io/deepseek-harness/en/reference/subsystems/system-prompt) |
| ZCode | `/zai-org/zcode`, `/websites/zcode_z_ai_en` | `https://zcode.z.ai/en/docs/welcome` | [AGENTS.md](https://zcode.z.ai/en/docs/agents) · [beceriler](https://zcode.z.ai/en/docs/skill) · [MCP](https://zcode.z.ai/en/docs/mcp-services) · [kurulum](https://zcode.z.ai/en/docs/install) · [eklentiler](https://zcode.z.ai/en/docs/plugin) |
| Google Antigravity | `/websites/antigravity_google`, `/google-antigravity/antigravity-cli` | `https://antigravity.google/llms.txt` | [kurallar](https://antigravity.google/docs/rules/) · [beceriler](https://antigravity.google/docs/skills/) · [MCP](https://antigravity.google/docs/mcp/) · [CLI](https://antigravity.google/docs/cli/troubleshooting/) |
| OpenCode | `/anomalyco/opencode`, `/websites/opencode_ai` | `https://opencode.ai/docs/llms.txt` | [talimatlar](https://opencode.ai/docs/instructions/) · [beceriler](https://opencode.ai/docs/skills/) · [MCP](https://opencode.ai/docs/mcp-servers/) · [yapılandırma](https://opencode.ai/docs/config/) |

ZCode için kurulumu öğreten resmî eklenti `zcode-guide`'dur (`zcode-configuration-guide`, `diagnosing-skills`, `diagnosing-mcp` becerileri). DSH ve OpenCode için kurulumu öğreten resmî beceri bulunamadı; bu platformlarda üstteki dokümanlar kullanılır.

## Kurulumda uyulacak yol kuralları

- **MCP komut yolu mutlak:** her MCP girdisinin `command` değeri kurulum sırasında `command -v` (Unix) ya da `Get-Command` (Windows) ile çözülüp mutlak yola yazılır. Grafik arayüzden başlayan ajan (macOS'ta Dock'tan açılan masaüstü uygulaması) kabuk PATH'ini görmez; `npx`, `uvx`, `context-mode` gibi yalın adlar sunucuyu başlatamaz. Gerekirse girdiye `env.PATH` eklenir.
- **Paket sürümü sabit:** MCP girdisindeki her paket envanterdeki sürümü taşır (`paket@sürüm`, `paket==sürüm`, `git+https://…@sürüm`).
- **Beceri tek dizin:** ZCode, DSH ve OpenCode kanonik `~/.agents/skills` dizinini okur; Antigravity `~/.gemini/config/skills`. Aynı beceri ikinci bir dizine kopyalanmaz ya da bağlantılanmaz.
- **DSH beceri sırası:** `<proje>/.dsh/skills` → `<proje>/.agents/skills` → özel dizinler → `~/.dsh/skills` → `~/.agents/skills`.
