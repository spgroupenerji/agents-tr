---
description: "Kurulum bağımlılıkları: zorunlu ve opsiyonel seçime bağlı araçlar, en az sürümler, platform başına kurulum komutları ve doğrulama."
version: "v202612150659"
---

# Kurulum Bağımlılıkları

Bu dosya, `01-yuklenecekler/` envanterindeki araçların kurulabilmesi için gereken sistem bağımlılıklarını ve platform başına kurulum komutlarını tanımlar. KURULUM Aşama −1 bu tabloyu ölçer; zorunlu bir bağımlılık eksikse plana eklenir ve kullanıcı onayından sonra kurulur.

## Zorunlu bağımlılıklar

| Bağımlılık | En az | Denetim | Neden |
| --- | --- | --- | --- |
| Node.js | 22.13 (önerilen güncel LTS; context-mode hook'ları için 24.15) | `node --version` | depo araçları, npm ile kurulan araçlar ve context-mode hook'ları |
| Python 3 | 3.10 | `python3 --version`; Windows `py --version` | uv tool, pipx ve Python bağımlı araçlar |
| git | güncel kararlı | `git --version` | etiketli klon ve kaynak edinme |
| uv | güncel kararlı | `uv --version` | envanterdeki `uv tool install` ve `uvx` satırları |
| Google Chrome | güncel kararlı | Aşama 3a'da seçilen `uygulama` yolu | Chrome DevTools MCP |

## Koşullu bağımlılıklar

| Bağımlılık | En az | Denetim | Koşul | Neden |
| --- | --- | --- | --- | --- |
| FFmpeg | güncel kararlı | `ffmpeg -version` | 06 programatik video satırlarından biri onaylandığında | video render |
| Blender (uygulama) | güncel kararlı | `blender --version` | 07 `mcp-for-blender` satırı istendiğinde | 3B köprüsü; kurulum planında ayrı soru |
| Inkscape (uygulama) | güncel kararlı | `inkscape --version` | 08 `inkscape_mcp` satırı istendiğinde | vektör köprüsü; kurulum planında ayrı soru |
| CMake / make | güncel | `cmake --version` / `make --version` | 03 joltphysics/Effekseer satırı elle kurulurken | C++ derleme; katalog kaydı olmadan `indir` kullanılmaz |
| Rust/Cargo | güncel | `cargo --version` | 07 sculta satırı Rust yolu seçildiğinde | Node yolu seçilmediyse |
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

Arch ve diğer dağıtımlarda eşdeğer paket adları kullanılır; dağıtımın Node.js sürümü 22.13'ün altındaysa NodeSource veya nvm ile güncel LTS kurulur. NodeSource ana sürümü kurulum anında `nodejs.org` üzerinden doğrulanır (2026-12 itibarıyla güncel LTS 26.x).

## Kurulum ilkesi

1. Önce denetle; kurulu ve en az sürümü karşılayan bağımlılığa dokunma.
2. Eksik zorunlu bağımlılığı plana yaz; kullanıcı onayından sonra paket yöneticisiyle kur ve çözülen sürümü rapora yaz.
3. Paket yöneticisinde bulunmayan resmî yükleyicileri (uv, Chrome) yalnız kullanıcı onayıyla çalıştır.
4. Yüzen `@latest` ve sürümsüz `npx -y` kullanma; paket yöneticisinin sürümü en az sürümün altındaysa resmî kaynaktan güncel kararlı sürümü kur.
5. Kurulumdan sonra `node --version`, `python3 --version`, `git --version`, `uv --version` ve gerekiyorsa `make --version` ile Chrome yolunu doğrula.
6. fastsh tek dosyalık Windows release ikilisidir; ek çalışma zamanı bağımlılığı yoktur ve yalnız Windows 10/11 x64/ARM64'te kurulur.
