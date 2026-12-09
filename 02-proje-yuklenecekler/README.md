---
description: "Proje kataloğu: arayüz tasarımı, hareket ve animasyon, SEO/GEO, oyun geliştirme, tersine mühendislik ve video/3B araçları; global kurulmaz, açık taleple projeye kurulur."
version: "v202612090732"
---

# Proje Kataloğu

> **Kapsam:** 01 kurulumunda bu dizin **içerik olarak okunmaz ve hiçbir araç kurulmaz**. 01 kurulumu yalnız bu kataloğun bayt kopyasını `~/.agents/agents-tr/proje-kur/` altına alır. Kullanıcı açıkça istediğinde ajan `proje-kur` ile kaydı bulur, yöntemi ve sürümü resmî kaynaktan çözer, yalnız o projeye kurar. Sözleşme: [PROJE-KURULUM.md](PROJE-KURULUM.md). Sade bağlantı listesi: [linkler.md](linkler.md)

Katalog **hedef + kritik sınır + doğrulama** taşır. Tablodaki `skill-paketi`, `python-venv`, `python-mcp` gibi etiketler insan sınıflandırmasıdır; yürütme `katalog.json` adımlarıyla (`kopyala`, `pip`, `npm`, `indir`, `mcp`, `komut`) yapılır. Sürüm kurulum anında resmî kaynaktan çözülür; satırdaki sürüm yalnız bilgi kaydıdır.

## Çalıştırılabilir Katalog

```bash
node ~/.agents/agents-tr/proje-kur.mjs liste
node ~/.agents/agents-tr/proje-kur.mjs plan seo-expert --proje .
node ~/.agents/agents-tr/proje-kur.mjs kur seo-expert geo-optimizer agent-reach mcp-gsc --proje .
node ~/.agents/agents-tr/proje-kur.mjs durum --proje .
node ~/.agents/agents-tr/proje-kur.mjs kaldir seo-expert --proje .
```

Kayıt biçimi, adım tipleri ve platform MCP hedefleri [PROJE-KURULUM.md](PROJE-KURULUM.md) içindedir. Pilot satırları: `seo-expert`, `geo-optimizer`, `agent-reach`, `mcp-gsc`. Diğer satırlar için `katalog.json` kaydı yoksa ajan resmî kaynaktan kurar; tablo insan görünümüdür.

## 1. SEO, GEO ve Web Araştırma

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [eyaprak/seo-expert](https://github.com/eyaprak/skills/tree/main/seo-expert) | skill | proje | Uçtan uca SEO içerik hattı: trend, araştırma, plan, kalite kapılı yazım ve yayına hazır HTML. **Sınır:** Node (kalite kapısı), ağ. | skill-paketi (seo-geo) | `.agents/skills/seo-expert/SKILL.md` ve `scripts/quality-gate.mjs` |
| [Auriti-Labs/geo-optimizer-skill](https://github.com/Auriti-Labs/geo-optimizer-skill) | CLI / MCP / skill | proje | GEO/AEO denetimi ve 0-100 puanlama. **Sınır:** Python; MCP için `[mcp]` eki; ağ. | python-venv + python-mcp + skill-paketi (seo-geo) | `geo --version` · proje MCP `geo-mcp` `tools/list` yanıtı |
| [Panniantong/Agent-Reach](https://github.com/Panniantong/Agent-Reach) | CLI | proje | Twitter, Reddit, YouTube, GitHub, Bilibili ve XiaoHongShu okuma/arama. **Sınır:** Python; ağ; API ücreti yok. | python-venv | `agent-reach version` JSON yanıtı |
| [AminForou/mcp-gsc](https://github.com/AminForou/mcp-gsc) | MCP | proje | Google Search Console verisini doğal dille sorgulama. **Sınır:** Python; OAuth veya servis hesabı JSON'u; `.env`; ağ. | python-venv + python-mcp | Proje MCP listesinde `mcp-gsc` · kimlik bilgisi yoksa yalnız `import gsc_server` doğrulanır |

## 2. Oyun Geliştirme

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | skill | proje | 77 oyun geliştirme becerisi ve `gamedev-router` (Godot, Unity, Unreal, Ebitengine, Bevy, Phaser, PixiJS, three.js, Defold, LÖVE, pygame, Roblox). **Sınır:** Apache-2.0; motor becerileri; `godot-export` → `godot-export-game`. | skill-paketi (oyun) | `.agents/skills/gamedev-router/SKILL.md` ve motor becerileri görünür |
| [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | skill | proje | Three.js ve React Three Fiber için 13 güncel API becerisi. **Sınır:** MIT; Node (örnekler). | skill-paketi (oyun) | `.agents/skills/threejs-fundamentals/SKILL.md` ve 13 beceri klasörü |
| [jrouwe/joltphysics](https://github.com/jrouwe/joltphysics) | kütüphane | proje | C++17 rigid-body fizik ve çarpışma kütüphanesi; çok dil bağlayıcısı ve motor entegrasyonları. **Sınır:** C++17; MIT; sürüm upstream. | kutuphane (CMake/vendor) | HelloWorld derlenir · `Jolt` hedefi projede linklenir |
| [effekseer/Effekseer](https://github.com/effekseer/Effekseer) | araç / kütüphane | proje+makine | Parçacık efekti editörü ve çalışma zamanı kütüphaneleri. **Sınır:** MIT; editör masaüstü, runtime proje içi; platform matrisi geniş. | makine (editör) + kutuphane (runtime) | Editör açılır · runtime örnek sahnesi `.efkefc` efektini oynatır |

## 3. Tersine Mühendislik

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [aicodeking/leanrea](https://github.com/aicodeking/leanrea) | skill | proje | Hedef türüne göre en hızlı tersine mühendislik komutunu seçtirir. **Sınır:** Harici araçlar (`otool`, `jadx`, `binwalk`); platform. | skill-paketi (tersine-muhendislik) | `.agents/skills/leanrea/SKILL.md` |
| [Jakeschincariol/replica-skill](https://github.com/Jakeschincariol/replica-skill) | skill | proje | Uygulamayı inceleyip yeniden kuran 12 `replica-*` becerisi. **Sınır:** Harici derleme/inceleme araçları; platform. | skill-paketi (tersine-muhendislik) | `.agents/skills/replica-recon/SKILL.md` ve `replica-build/SKILL.md` |
| [storytold/craft-anything](https://github.com/storytold/craft-anything) | CLI / MCP | proje | Yazılımın çalışmasını inceleyip ajanla kendi sürümünü kuran Rust motoru; 320 araç. **Sınır:** Apache-2.0; erken alfa; Rust ikilisi; platform. | ikili | `craft-anything-cli --version` · `doctor` |

## 4. Arayüz Tasarımı

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | veri | proje | Marka tasarım dillerini `DESIGN.md` olarak toplayan arşiv; proje köküne kopyalanan dosya ile ajan o standartta arayüz üretir. **Sınır:** yalnız Markdown; araç ve bağımlılık yok. | veri | `.agents/veri/awesome-design-md/design-md/` altında 84+ `DESIGN.md` · proje kökünde seçilen `DESIGN.md` |

## 5. Hareket ve Animasyon

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [motiondivision/motion](https://github.com/motiondivision/motion) | kütüphane | proje | React, Vue ve JavaScript için gesture, yay, layout geçişi ve scroll bağlantılı animasyon kütüphanesi (eski adı Framer Motion). **Sınır:** proje bağımlılığı; sürüm upstream. | node-proje | `package.json` bağımlılığında `motion` · `npm ls motion` |
| [remotion-dev/remotion](https://github.com/remotion-dev/remotion) | kütüphane | proje | React bileşenleriyle programatik video. **Sınır:** Node; Chrome; Remotion şirket lisansı; sürüm upstream. | node-proje | `npx remotion --version` · `package.json` bağımlılığı |

## 6. Video, 3B ve Simülasyon

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [latent-spaces/brag](https://github.com/latent-spaces/brag) | skill | proje | Projeyi tek komutla kısa lansman videosuna çevirir; üretimi HyperFrames'e devreder. **Sınır:** Node 22+, FFmpeg, `npx hyperframes`, ağ. | skill-paketi (video) | `.agents/skills/brag/SKILL.md` · `ffmpeg -version` · `npx hyperframes doctor` |
| [calesthio/OpenMontage](https://github.com/calesthio/OpenMontage) | CLI | proje | Remotion, FFmpeg ve video/ses modellerini 12 üretim hattında orkestre eder. **Sınır:** Python 3.10+, Node 18+, FFmpeg, make; ağ. | proje-kopya | Kurulum betiği hatasız biter · OpenMontage becerileri projede görünür |
| [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) | skill | proje | 99 film stiliyle kodla film üretir. **Sınır:** Node/FFmpeg/Python; ilk kullanımda kütüphaneyi `~/lemo-opuscar` altına indirir (proje dışı) — kullanıcı onayı. | skill-paketi (video) | `.agents/skills/lemo-opuscar/SKILL.md` · `bash -n scripts/setup.sh` |
| [omergocmen/anything2explainer](https://github.com/omergocmen/anything2explainer) | skill | proje | Konuyu seslendirmeli, altyazılı animasyon anlatımına çevirir. **Sınır:** Python (edge-tts, numpy, pillow, scipy); FFmpeg. | skill-paketi (video) + python-venv | `.agents/skills/anything2explainer/SKILL.md` ve `template/` |
| [img2threejs/img2threejs](https://github.com/img2threejs/img2threejs) | skill | proje | Referans görselden animasyona hazır prosedürel Three.js kodu üretir. **Sınır:** Node; npm paketi; ağ. | skill-paketi (video) | `.agents/skills/img2threejs/SKILL.md` |
| [elvarofficial/teardown](https://github.com/elvarofficial/teardown) | skill | proje | Makineleri sökülebilir 3B simülatöre ve videoya çevirir. **Sınır:** Node 20+, FFmpeg, Python 3, Playwright chromium; ağ. | skill-paketi (video) + node-proje | `.agents/skills/teardown/SKILL.md` ve `sims/` · `node sims/build.mjs v8-live` |
| [smokich.gosem.dev](https://smokich.gosem.dev/stil/) | site / skill | site | 11 hazır video stili ve `/stil` becerisi; storyboard, ses ve efekt istemi üretir. **Sınır:** Tarayıcı; headless Chrome + FFmpeg; sesli videoda Whisper. | site + skill-paketi (video) | Site erişilebilir · `.agents/skills/stil/SKILL.md` ve `out/final.mp4` |
| [leodavincs/maskot](https://github.com/leodavincs/maskot) | CLI / skill | proje | 2B maskotu konuşturup sahneye koyar; Türkçe dudak senkronu. **Sınır:** Python 3.10+, FFmpeg, numpy/Pillow; MIT (örnekler MIT dışı). | python-venv + skill-paketi (video) | `maskot doctor` · `.agents/skills/maskot/SKILL.md` |
| [rany2/edge-tts](https://github.com/rany2/edge-tts) | CLI / kütüphane | proje | Edge nöral TTS: MP3 ve SRT, hız/perde/ses seçimi. **Sınır:** Python ≥3.9; GPL-3.0; ağ (Edge hizmeti). | python-venv | `edge-tts --help` · örnek MP3 üretimi |
| [leodavincs/kalem](https://github.com/leodavincs/kalem) | skill | proje | Kodla video: sahneleri motorlara böler, geçiş ve kareye kilitli ses ekler. **Sınır:** Node 22.12+, Python 3, FFmpeg, Chrome; MIT; `ortak/font` SIL OFL. | skill-paketi (video) + node-proje | `.agents/skills/kalem/SKILL.md` · `birlestir.py` örnek çıktısı |
| [JuneYaooo/rea-video](https://github.com/JuneYaooo/rea-video) | skill / CLI | proje | Videoyu sahne sahne analiz eder, çekim türünü kanıtla ayırır ve yeniden çekim planı çıkarır. **Sınır:** Python 3.10+, FFmpeg, Apache-2.0; OCR eki; isteğe bağlı Gemini/Doubao. | python-venv + skill-paketi (video) | `rea-video prefs` yanıtı · `.agents/skills/rea-video/SKILL.md` |
| [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) | CLI / MCP / kütüphane / skill | proje | Ajanlar için saf Rust başsız 3B modelleme motoru; başsız Blender'a bağımsız alternatif: B-rep, manifold CSG, bevel/shell/subdivision, deklaratif pipe dili; GLB, OBJ, STL, STEP ve 3MF dışa aktarım, GPU'suz PNG render ve SVG plan. **Sınır:** Node (npx/npm) veya Rust/Cargo; GPL-3.0-or-later; GPU gerekmez. | node-proje + skill-paketi | `.agents/skills/sculta/SKILL.md` · `npx -y sculta-3d --version` |

## Paketler

Beceri paketi manifestleri `paketler/` altındadır. Beceri içermeyen bölümler (Arayüz Tasarımı, Hareket ve Animasyon) paket manifesti almaz; bu satırlar katalogdaki strateji sınıfıyla kurulur. Bölüm-paket eşlemesi ve manifest biçimi: [paketler/README.md](paketler/README.md).
