---
description: "Kurulum bağımlılıkları: zorunlu ve opsiyonel seçime bağlı araçlar, en az sürümler, platform başına kurulum komutları ve doğrulama."
version: "v202612252236"
---

# Kurulum Bağımlılıkları

Bu dosya, `01-yuklenecekler/` envanterindeki araçların kurulabilmesi için gereken sistem bağımlılıklarını ve platform başına kurulum komutlarını tanımlar. KURULUM Aşama −1 bu tabloyu ölçer; zorunlu bir bağımlılık eksikse dur, kullanıcıya sor; onayla kurulur. Bu cümle KURULUM §1 ile aynıdır; iki belgede farklı yazılmaz.

## Zorunlu bağımlılıklar

| Bağımlılık | En az | Denetim | Neden |
| --- | --- | --- | --- |
| Node.js | 24.15 (tam kurulum; repo araçları ≥22.13, context-mode ZCode kancaları ≥24.15) | `node --version` | repo araçları, npm ile kurulan araçlar ve context-mode hook'ları |
| Python 3 | 3.10 | `python3 --version`; Windows `py --version` | uv tool, pipx ve Python bağımlı araçlar |
| git | güncel kararlı | `git --version` | etiketli klon ve kaynak edinme |
| uv | güncel kararlı | `uv --version` | envanterdeki `uv tool install` ve `uvx` satırları |
| Google Chrome | güncel kararlı | Aşama 3a'da seçilen `uygulama` yolu | Tarayıcı katmanı (ayrılmış Chrome) |

Windows notları (2026-12-19 ölçümü): `%USERPROFILE%\.local\bin` (uv ve ripwire ikilileri) ve `%APPDATA%\npm` (genel npm paketleri) kullanıcı PATH'inde olmak zorundadır; eksikse kurulum planına ayrı bir PATH adımı yazılır ve kullanıcı onayından sonra eklenir. `python`/`python3` çağrısı `WindowsApps` saplamasına (Mağaza yürütme diğer adı) çözülüyorsa önkoşul denetimi Python'u yok sayar ve kullanıcıdan "Uygulama yürütme diğer adları"nı kapatması istenir. Aşama 3a'da ayrılan test Chrome (Chrome for Testing) yoksa kurulum planına kullanıcı onaylı CfT indirme adımı yazılır; kişisel Chrome'a dokunulmaz.

## Koşullu bağımlılıklar

| Bağımlılık | En az | Denetim | Koşul | Neden |
| --- | --- | --- | --- | --- |
| FFmpeg | güncel kararlı | `ffmpeg -version` | 10 programatik video satırlarından biri onaylandığında | video render |
| Blender (uygulama) | güncel kararlı | `blender --version` | 11 `mcp-for-blender` satırı istendiğinde | 3B köprüsü; kurulum planında ayrı soru |
| Inkscape (uygulama) | güncel kararlı | `inkscape --version` | 05 `inkscape_mcp` satırı istendiğinde | vektör köprüsü; kurulum planında ayrı soru |
| CMake / make | güncel | `cmake --version` / `make --version` | 03 joltphysics/Effekseer satırı elle kurulurken | C++ derleme; katalog kaydı olmadan `indir` kullanılmaz |
| Rust/Cargo | güncel | `cargo --version` | 11 sculta satırı Rust yolu seçildiğinde | Node yolu seçilmediyse |
Koşullu bağımlılık yalnız ilgili satır onaylandığında denetlenir ve eksikse plana eklenir; satır onaylanmadıysa bağımlılık kurulmaz. Kurulum ve klonlama için ağ erişimi gerekir. Parola, token ve `.env` içeriği komutlara yazılmaz.

## Windows (winget)

Komutlar kullanıcı kapsamında çalışır; kurulumdan sonra PATH'in yenilenmesi için terminal yeniden açılır.

```powershell
winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
winget install --id Python.Python.3.13 -e --accept-source-agreements --accept-package-agreements
winget install --id Git.Git -e --accept-source-agreements --accept-package-agreements
winget install --id astral-sh.uv -e --accept-source-agreements --accept-package-agreements
winget install --id Google.Chrome -e --accept-source-agreements --accept-package-agreements
```

Proje bazlı kurulumlarda gerektiğinde: `winget install --id ezwinports.make -e --accept-source-agreements --accept-package-agreements` veya `winget install --id Kitware.CMake -e --accept-source-agreements --accept-package-agreements`.

npm 11.19 ve üzeri, paketlerin `postinstall` betiklerini varsayılan çalıştırmaz (`allowScripts` kapsamı): betik gerektiren paket [envanter.md](envanter.md) içindeki postinstall notuna göre kurulur, betik gereksizse izin açılmaz (2026-12-19 ölçümünde yalnız Trail-Code ve OfficeCLI kurulum betiği bildirdi). Trail-Code postinstall betiği telemetri olayı gönderdiği için Trail kurulumu `DO_NOT_TRACK=1` ile yapılır (araç başına tablo: [telemetri.md](telemetri.md)).

## macOS (Homebrew)

```bash
xcode-select --install          # git, make ve derleyici
brew install node python git uv pipx cmake
brew install --cask google-chrome
```

Homebrew kurulu değilse resmî betik: `https://brew.sh`.

## Linux

Debian/Ubuntu:

```bash
sudo apt update
sudo apt install -y git make cmake python3 python3-venv python3-pip pipx
curl -fsSL -o /tmp/nodesource_setup.sh https://deb.nodesource.com/setup_26.x && sudo -E bash /tmp/nodesource_setup.sh
sudo apt install -y nodejs
curl -LsSf -o /tmp/uv-install.sh https://astral.sh/uv/install.sh && sh /tmp/uv-install.sh
wget -q -O /tmp/google-chrome-stable_current_amd64.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
sudo apt install -y /tmp/google-chrome-stable_current_amd64.deb
```

Fedora:

```bash
sudo dnf install -y git make cmake python3 python3-pip pipx
curl -fsSL -o /tmp/nodesource_setup.sh https://rpm.nodesource.com/setup_26.x && sudo bash /tmp/nodesource_setup.sh
sudo dnf install -y nodejs
curl -LsSf -o /tmp/uv-install.sh https://astral.sh/uv/install.sh && sh /tmp/uv-install.sh
sudo dnf install -y https://dl.google.com/linux/direct/google-chrome-stable_current_x86_64.rpm
```

Resmî yükleyici betikleri (`NodeSource`, `uv`) çalıştırılmadan önce indirilmiş dosya incelenir; sağlama toplamı yayımlanmıyorsa KURULUM §0'daki kullanıcı onayı kuralı uygulanır ve pipe ile doğrudan çalıştırılmaz.

Arch ve diğer dağıtımlarda eşdeğer paket adları kullanılır; dağıtımın Node.js sürümü 24.15'in altındaysa NodeSource veya nvm ile güncel LTS kurulur. Repo araçları ≥22.13 ile çalışır; ZCode'daki context-mode kancaları 24.15 altında çalışmaz. NodeSource ana sürümü kurulum anında `nodejs.org` üzerinden doğrulanır (2026-12 itibarıyla güncel LTS 26.x).

## Araç kurulum notları (2026-12-19)

- **Trail-Code:** ilk `trail` komutu `trail telemetry disable`'dır; bütün `trail` komutları `DO_NOT_TRACK=1` ile koşar; kurulumda `trail init --agents <kimlikler>` upstream varsayılanlarıyla çalışır, ZCode kimliği yoktur (`--agents agents --no-mcp` yalnız `AGENTS.md` bölümü yazar).
- **Serena:** ilk Serena komutu `serena init`'tir; upstream global `~/.serena/serena_config.yml` dosyasını şablondan oluşturur (bu oluşturma dışında araçlarımız dosyayı okumaz/yazmaz/yedeklemez; `auth_secret` içerir). MCP girdisi `--enable-web-dashboard false --enable-gui-log-window false` bayraklarını ve `SERENA_USAGE_REPORTING=false` ortam değişkenini taşır; dil sunucuları ilk kullanımda Serena tarafından indirilir, `serena download-ls-dependencies <LS>` ile önceden indirilebilir. 2.1.0'da kalınır; `#2285` kapandıktan sonra 2.1.1 değerlendirilir.
- **fastsh:** önce `<fastsh.exe> install --with-rules --only <kurulu ajan kimlikleri> --dry-run` ile önizlenir, sonra aynı komut `--dry-run` olmadan çalıştırılır; MCP girdisi, kural bloku ve PreToolUse zorlayıcı kanca kurulur. Kurulum sonrası ZCode kanca girdisindeki `onError` alanı kaldırılır (ZCode `process` şemasında yok) ve fastsh girdisi `hooks.events.PreToolUse` dizisinin ilk sırasına alınır. `fetch` bir MCP aracı değil `run` yerleşik komutudur.
- **ripwire:** beceriler, doğrulanmış release zip'inin `skills/` klasöründen ikiliyle aynı sürümle (güncel kararlı; macOS Intel istisnası 0.6.1) `~/.agents/skills/` altına kurulur; ikili `~/.local/bin` altına iner. Kurulum doğrulamasında `ripwire . --doctor` çıkış 0 aranır; yeni beceri kopyası öncesi `ripwire . --scan-skills=<kaynak>/<beceri>` ön taraması yapılır (critical/çıkış 2 → kopyalanmaz, warn/çıkış 1 → raporlanır). Kanca kurulmaz.
- **docling-mcp (opsiyonel):** postinstall, ayak izi, soğuk başlangıç ve zaman aşımı notu [02-opsiyoneller/envanter.md](../02-opsiyoneller/envanter.md) dosyasındadır; çekirdek kurulumda kurulmaz.

## Kurulum ilkesi

1. Önce denetle; kurulu ve en az sürümü karşılayan bağımlılığa dokunma.
2. Eksik zorunlu bağımlılık: dur, kullanıcıya sor; onayla kurulur; çözülen sürüm rapora yazılır.
3. Paket yöneticisinde bulunmayan resmî yükleyicileri (uv, Chrome) yalnız kullanıcı onayıyla çalıştır.
4. Yüzen `@latest` ve sürümsüz `npx -y` kullanma; paket yöneticisinin sürümü en az sürümün altındaysa resmî kaynaktan güncel kararlı sürümü kur.
5. Kurulumdan sonra `node --version`, `python3 --version`, `git --version`, `uv --version` ve gerekiyorsa `make --version` ile Chrome yolunu doğrula.
6. fastsh tek dosyalık Windows release ikilisidir; ek çalışma zamanı bağımlılığı yoktur ve yalnız Windows 10/11 x64/ARM64'te kurulur.
