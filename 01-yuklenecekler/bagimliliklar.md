---
description: "Kurulum bağımlılıkları: zorunlu araçlar, en az sürümler, platform başına kurulum komutları ve doğrulama."
version: "v202612051724"
---

# Kurulum Bağımlılıkları

Bu dosya, `01-yuklenecekler/` envanterindeki araçların kurulabilmesi için gereken sistem bağımlılıklarını ve platform başına kurulum komutlarını tanımlar. KURULUM Aşama −1 bu tabloyu ölçer; zorunlu bir bağımlılık eksikse plana eklenir ve kullanıcı onayından sonra kurulur.

## Zorunlu bağımlılıklar

| Bağımlılık | En az | Denetim | Neden |
| --- | --- | --- | --- |
| Node.js | 22.13 (önerilen güncel LTS) | `node --version` | depo araçları, npm ile kurulan araçlar, OpenMontage ve teardown |
| Python 3 | 3.10 (jev-ultrafast için 3.12) | `python3 --version`; Windows `py --version` | uv tool, pipx ve Python bağımlı araçlar |
| git | güncel kararlı | `git --version` | etiketli klon ve kaynak edinme |
| FFmpeg | güncel kararlı | `ffmpeg -version` | OpenMontage, brag, lemo-opuscar, teardown; video ve ses üretimi |
| uv | güncel kararlı | `uv --version` | envanterdeki `uv tool install` ve `uvx` satırları |
| Google Chrome | güncel kararlı | Aşama 3a'da seçilen `uygulama` yolu | Chrome DevTools MCP ve jev-ultrafast |

FFmpeg, seçilen satırlardan bağımsız olarak her kurulumda bulunur ve eksikse kurulur. `make` yalnız OpenMontage satırı için gerekir; Blender, Krita, Inkscape ve CMake gibi uygulama önkoşulları ilgili envanter satırında belirtilir. Kurulum ve klonlama için ağ erişimi gerekir. OpenMontage kurulumu ölçülen ~0,9 GB yer kaplar (venv ~0,4 GB, remotion bağımlılıkları ~0,3 GB); video ve 3B araçları model ve önbelleklerle büyüdüğü için en az 2 GB boş disk önerilir. Parola, token ve `.env` içeriği komutlara yazılmaz.

## Windows (winget)

Komutlar kullanıcı kapsamında çalışır; kurulumdan sonra PATH'in yenilenmesi için terminal yeniden açılır.

```powershell
winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
winget install --id Python.Python.3.13 -e --accept-source-agreements --accept-package-agreements
winget install --id Git.Git -e --accept-source-agreements --accept-package-agreements
winget install --id Gyan.FFmpeg -e --accept-source-agreements --accept-package-agreements
winget install --id astral-sh.uv -e --accept-source-agreements --accept-package-agreements
winget install --id Google.Chrome -e --accept-source-agreements --accept-package-agreements
```

Yalnız OpenMontage için: `winget install --id ezwinports.make -e --accept-source-agreements --accept-package-agreements`. CMake gerektiren satır için: `winget install --id Kitware.CMake -e --accept-source-agreements --accept-package-agreements`.

## macOS (Homebrew)

```bash
xcode-select --install          # git, make ve derleyici
brew install node python git ffmpeg uv pipx cmake
brew install --cask google-chrome
```

Homebrew kurulu değilse resmî betik: `https://brew.sh`.

## Linux

Debian/Ubuntu:

```bash
sudo apt update
sudo apt install -y git ffmpeg make cmake python3 python3-venv python3-pip pipx
curl -fsSL https://deb.nodesource.com/setup_26.x | sudo -E bash -
sudo apt install -y nodejs
curl -LsSf https://astral.sh/uv/install.sh | sh
wget -q https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
sudo apt install -y ./google-chrome-stable_current_amd64.deb
```

Fedora:

```bash
sudo dnf install -y git ffmpeg make cmake python3 python3-pip pipx
curl -fsSL https://rpm.nodesource.com/setup_26.x | sudo bash -
sudo dnf install -y nodejs
curl -LsSf https://astral.sh/uv/install.sh | sh
sudo dnf install -y https://dl.google.com/linux/direct/google-chrome-stable_current_x86_64.rpm
```

Arch ve diğer dağıtımlarda eşdeğer paket adları kullanılır; dağıtımın Node.js sürümü 22.13'ün altındaysa NodeSource veya nvm ile güncel LTS kurulur. NodeSource ana sürümü kurulum anında `nodejs.org` üzerinden doğrulanır (2026-12 itibarıyla güncel LTS 26.x).

## Kurulum ilkesi

1. Önce denetle; kurulu ve en az sürümü karşılayan bağımlılığa dokunma.
2. Eksik zorunlu bağımlılığı plana yaz; kullanıcı onayından sonra paket yöneticisiyle kur ve çözülen sürümü rapora yaz.
3. Paket yöneticisinde bulunmayan resmî yükleyicileri (uv, Chrome) yalnız kullanıcı onayıyla çalıştır.
4. Yüzen `@latest` ve sürümsüz `npx -y` kullanma; paket yöneticisinin sürümü en az sürümün altındaysa resmî kaynaktan güncel kararlı sürümü kur.
5. Kurulumdan sonra `node --version`, `python3 --version`, `git --version`, `ffmpeg -version`, `uv --version` ve gerekiyorsa `make --version` ile Chrome yolunu doğrula.
