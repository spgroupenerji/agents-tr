---
description: "Proje bazlı yüklenecek araçlar: SEO/GEO, oyun geliştirme, tersine mühendislik ve video/3B üretimi; global ajanlara kurulmaz, ilgili projeye yüklenir."
version: "v202612060735"
---

# Proje Bazlı Yüklenecekler

> **Kurulum ve güncelleme kapsamı dışındadır:** Ajan depoyu kurarken veya güncellerken bu dizine **bakmaz, açmaz, okumaz ve kurmaz**. Bu havuz kullanıcı içindir; kullanıcı ihtiyaç duyduğu bağlantıyı buradan seçip ajana açıkça komut verdiğinde yalnızca istenen araç ilgili projeye kurulur.
> Sade bağlantı listesi: [linkler.md](linkler.md)

Kullanıcı proje içi paket yüklemesi istediğinde proje bazlı beceri paketleri `~/.agents/skills-packs/<paket>/` altından `node ~/.agents/agents-tr/skills-yukle.mjs yukle <paket>` komutuyla çalışılan deponun `.agents/skills` dizinine kopyalanabilir (`.agents/` izlenmez ya da bilinçli commit edilir). MCP, CLI ve kütüphane türündeki araçlar da yalnız kullanıcının açıkça belirttiği projenin kendi yapılandırmasına (`.mcp.json`, `.zcode/config.json`, `package.json`) ya da ilgili proje ortamına kurulur; global ajan yapılandırmalarına eklenmez.

## 1. SEO, GEO ve Web Araştırma

| Repo | Tür | Rol ve Ayrıntı | Kurulum (Proje Bazlı) | Doğrulama |
| --- | --- | --- | --- | --- |
| [eyaprak/seo-expert](https://github.com/eyaprak/skills/tree/main/seo-expert) | skill | Uçtan uca SEO içerik üretim hattı: trend analizi, derin araştırma, ana hat planlama, kalite kapılı yazım ve yayına hazır HTML çıktısı. | Paket: `seo-geo` (`skills-yukle yukle seo-geo`) · veya `git clone --depth 1` + `seo-expert/` klasörünü `.agents/skills/` altına kopyala | `.agents/skills/seo-expert/SKILL.md` ve `scripts/quality-gate.mjs` |
| [Auriti-Labs/geo-optimizer-skill](https://github.com/Auriti-Labs/geo-optimizer-skill) | CLI / MCP / skill | Sitenin ChatGPT, Perplexity, Gemini ve Google AI Overviews tarafından alıntılanabilirliğini 0-100 puanlayan açık kaynak GEO/AEO denetim aracı (PyPI 4.31.2). | Paket: `seo-geo` (`skills-yukle yukle seo-geo`) · CLI: `uvx --from geo-optimizer-skill==4.31.2 geo audit --url <adres>` veya `uv tool install geo-optimizer-skill==4.31.2` · proje MCP: `geo-mcp` | `geo --help` · `.agents/skills/geo-optimizer/SKILL.md` |
| [Panniantong/Agent-Reach](https://github.com/Panniantong/Agent-Reach) | CLI | Ajana internet gözü: Twitter, Reddit, YouTube, GitHub, Bilibili ve XiaoHongShu okuma/arama için tek CLI, API ücreti yok (PyPI 0.1.0). | `uv tool install agent-reach==0.1.0` (veya `pipx install agent-reach==0.1.0`) · proje içinde çağrı | `agent-reach --help` · örnek sorgu yanıt döner |
| [AminForou/mcp-gsc](https://github.com/AminForou/mcp-gsc) | MCP | Google Search Console verisini doğal dille sorgulamak için MCP sunucusu (PyPI 0.4.2; OAuth veya servis hesabı JSON'u gerektirir). | `uv tool install mcp-search-console==0.4.2` + proje MCP yapılandırmasına `{command: <mcp-search-console mutlak yolu>, args: []}` ve `.env` kimlik bilgileri | Proje MCP listesinde `mcp-gsc` · GSC sorgu aracı yanıt verir |

## 2. Oyun Geliştirme

| Repo | Tür | Rol ve Ayrıntı | Kurulum (Proje Bazlı) | Doğrulama |
| --- | --- | --- | --- | --- |
| [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | skill | 77 oyun geliştirme becerisi ve `gamedev-router` yönlendiricisi (Godot, Unity, Unreal, Ebitengine, Bevy, Phaser, PixiJS, three.js, Defold, LÖVE, pygame, Roblox; Apache-2.0). Çakışan `godot-export` becerisi `godot-export-game` adıyla normalleştirilir. | Paket: `oyun` (`skills-yukle yukle oyun`) · veya `npx skills add gamedev-skills/awesome-gamedev-agent-skills` (proje düzeyi `.agents/skills`) | `.agents/skills/gamedev-router/SKILL.md` ve motor becerileri görünür |

## 3. Tersine Mühendislik

| Repo | Tür | Rol ve Ayrıntı | Kurulum (Proje Bazlı) | Doğrulama |
| --- | --- | --- | --- | --- |
| [aicodeking/leanrea](https://github.com/aicodeking/leanrea) | skill | REA'nın MCP katmanını atıp 8 KB'lık tek `SKILL.md` ile ajana hedef türüne göre en hızlı komutu (`otool`, `jadx`, `binwalk` vb.) seçtiren tersine mühendislik becerisi. | Paket: `tersine-muhendislik` (`skills-yukle yukle tersine-muhendislik`) · veya `npx skills add aicodeking/leanrea` | `.agents/skills/leanrea/SKILL.md` |
| [Jakeschincariol/replica-skill](https://github.com/Jakeschincariol/replica-skill) | skill | Herhangi bir uygulamayı tersine mühendislikle klonlayıp yeniden kuran, hatalarını ayıklayan beceri takımı (12 `replica-*` becerisi). | Paket: `tersine-muhendislik` (`skills-yukle yukle tersine-muhendislik`) · veya `git clone --depth 1` + kökteki `replica-*` klasörlerini `.agents/skills/` altına kopyala | `.agents/skills/replica-recon/SKILL.md`, `replica-build/SKILL.md` |
| [storytold/craft-anything](https://github.com/storytold/craft-anything) | CLI / MCP | Yazılımın nasıl çalıştığını gerçek inceleme araçlarıyla anlayıp ajanla kendi sürümünü kuran açık kaynak Rust motoru: web, masaüstü/mobil, oyun ve dosya analizi; 320 araç CLI ve MCP (Apache-2.0, `v0.6.1`, erken alfa). | Release ikilisi `v0.6.1` (Windows portable zip / MSI, macOS DMG, Linux AppImage) · veya `cargo install --path apps/craft-anything-cli` · proje MCP: `{command: <craft-anything-cli mutlak yolu>, args: [mcp]}` | `craft-anything-cli --version` (`0.6.1`) · `craft-anything-cli doctor` |

## 4. Video, 3B ve Simülasyon

| Repo | Tür | Rol ve Ayrıntı | Kurulum (Proje Bazlı) | Doğrulama |
| --- | --- | --- | --- | --- |
| [remotion-dev/remotion](https://github.com/remotion-dev/remotion) | kütüphane | React bileşenleriyle programatik video üretme kütüphanesi (4.0.541). | Proje içi: `npm i remotion @remotion/cli` veya iskelet proje `npx create-video@latest` | Projede `npx remotion --version` çalışır · `package.json` bağımlılıkları |
| [latent-spaces/brag](https://github.com/latent-spaces/brag) | skill | Projeyi tek komutla kısa lansman videosuna çeviren beceri (`brag` ve `brag-slim`): proje kodunu doğrudan okur, üretimi HyperFrames'e devreder ve `brag-output/brag.mp4` çıkarır (MIT; Node 22+, FFmpeg, `npx hyperframes`). | Paket: `video` (`skills-yukle yukle video`) · veya `npx skills add latent-spaces/brag --skill brag` | `.agents/skills/brag/SKILL.md` · `ffmpeg -version` · `npx hyperframes doctor` |
| [calesthio/OpenMontage](https://github.com/calesthio/OpenMontage) | CLI | Remotion, FFmpeg ve yapay zekâ video/ses modellerini (Veo, Kling, TTS) 12 üretim hattında orkestre eden otonom video stüdyosu (Python 3.10+, Node 18+, FFmpeg, `make`). | `git clone --depth 1` + `cd OpenMontage` + `make setup` (yalnız kullanılacak proje/ortam için) | `make setup` hatasız biter · `.agents/skills/` altında OpenMontage becerileri |
| [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) | skill | 99 film stili kutusu (`STYLE.md`) ile video modeli kullanmadan kodla film üreten beceri (commit `439b98a`; ilk kullanımda kütüphaneyi `~/lemo-opuscar` altına indirir, Node/FFmpeg/Python ister). | Paket: `video` (`skills-yukle yukle video`) · veya sparse `git clone` ile `plugin/skills/lemo-opuscar/` proje `.agents/skills/` altına | `.agents/skills/lemo-opuscar/SKILL.md` · `bash -n scripts/setup.sh` |
| [omergocmen/anything2explainer](https://github.com/omergocmen/anything2explainer) | skill | Herhangi bir konuyu seslendirmeli, altyazılı ve bölüm çubuklu kara tuval animasyon anlatım videosuna çeviren beceri. | Paket: `video` (`skills-yukle yukle video`) · bağımlılık: `pip install edge-tts numpy pillow scipy` | `.agents/skills/anything2explainer/SKILL.md` ve `template/` |
| [img2threejs/img2threejs](https://github.com/img2threejs/img2threejs) | skill | Referans görseldeki nesneyi kalite kapılı ve animasyona hazır prosedürel Three.js koduyla yeniden inşa eden beceri (npm 0.2.0). | Paket: `video` (`skills-yukle yukle video`) · veya proje/tekil kurulum `npx --yes img2threejs@0.2.0 install` | `.agents/skills/img2threejs/SKILL.md` |
| [elvarofficial/teardown](https://github.com/elvarofficial/teardown) | skill | Makineleri tek çevrimdışı HTML sayfasında çalışan, sökülebilir 3B simülatöre ve 60 fps + prosedürel sesli videoya çeviren beceri (Node 20+, FFmpeg, Python 3). | Paket: `video` (`skills-yukle yukle video`) · kurulu klasörde `npm install && npx playwright install chromium` | `.agents/skills/teardown/SKILL.md` ve `sims/` · `node sims/build.mjs v8-live` |
