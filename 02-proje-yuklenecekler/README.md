---
description: "Proje kataloğu: arayüz tasarımı/stil/canlı web hareketi, programatik video (kodla video), 3B modelleme ve teknik simülasyon, SEO/GEO, oyun geliştirme ve tersine mühendislik; global kurulmaz, açık taleple projeye kurulur."
version: "v202612120607"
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

## 4. Arayüz Tasarımı, Stil ve Canlı Web Hareketi

Çıktısı tarayıcıda çalışan canlı arayüz, tasarım sistemi, stil rehberi, vektör ya da mikro etkileşim olanlar.

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | veri | proje | Marka tasarım dillerini `DESIGN.md` olarak toplayan arşiv; proje köküne kopyalanan dosya ile ajan o standartta arayüz üretir. **Sınır:** yalnız Markdown; araç ve bağımlılık yok. | veri | `.agents/veri/awesome-design-md/design-md/` altında 84+ `DESIGN.md` · proje kökünde seçilen `DESIGN.md` |
| [Nutlope/hallmark](https://github.com/Nutlope/hallmark) | skill | proje | AI kalıbı görünümünü reddeden tasarım becerisi; 50 tema malzemesi, Floor/Reflex/Finish kapıları ve gerçek tarayıcıda denetim. **Sınır:** MIT; tarayıcı doğrulaması. | skill-paketi (tasarim) | `.agents/skills/hallmark/SKILL.md` |
| [smokich.gosem.dev](https://smokich.gosem.dev/stil/) | site / skill | site | 11 hazır video stili ve `/stil` becerisi; storyboard, ses ve efekt istemi üretir. **Sınır:** Tarayıcı; headless Chrome + FFmpeg; sesli videoda Whisper. | site + skill-paketi | Site erişilebilir · `.agents/skills/stil/SKILL.md` ve `out/final.mp4` |
| [motiondivision/motion](https://github.com/motiondivision/motion) | kütüphane | proje | React, Vue ve JavaScript için gesture, yay, layout geçişi ve scroll bağlantılı animasyon kütüphanesi (eski adı Framer Motion); canlı web arayüzünde mikro etkileşimler için. **Sınır:** proje bağımlılığı; sürüm upstream. | node-proje | `package.json` bağımlılığında `motion` · `npm ls motion` |


## 5. Programatik Video (Kodla Video Üretimi)

Kod yazarak doğrudan MP4/video render eden ve seslendirenler.

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | kütüphane / CLI / skill | proje | HTML/CSS/JS ve animasyondan deterministik MP4 video üreten açık kaynak video çerçevesi; `brag` üretimini buna devreder. **Sınır:** Apache-2.0; Node ≥22.19; FFmpeg. | node-proje | `npx hyperframes doctor` · örnek proje MP4 render eder |
| [remotion-dev/remotion](https://github.com/remotion-dev/remotion) | kütüphane | proje | React bileşenleriyle programatik video render eder. **Sınır:** Node; Chrome; Remotion şirket lisansı; sürüm upstream. | node-proje | `npx remotion --version` · `package.json` bağımlılığı |
| [latent-spaces/brag](https://github.com/latent-spaces/brag) | skill | proje | Projeyi tek komutla kısa lansman videosuna çevirir; üretimi HyperFrames'e devreder. **Sınır:** Node 22+, FFmpeg, `npx hyperframes`, ağ. | skill-paketi (video) | `.agents/skills/brag/SKILL.md` · `ffmpeg -version` · `npx hyperframes doctor` |
| [leodavincs/kalem](https://github.com/leodavincs/kalem) | skill | proje | Kodla video: sahneleri motorlara böler, geçiş ve kareye kilitli ses ekler. **Sınır:** Node 22.12+, Python 3, FFmpeg, Chrome; MIT; `ortak/font` SIL OFL. | skill-paketi (video) + node-proje | `.agents/skills/kalem/SKILL.md` · `birlestir.py` örnek çıktısı |
| [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) | skill | proje | 99 film stiliyle kodla film üretir. **Sınır:** Node/FFmpeg/Python; ilk kullanımda kütüphaneyi `~/lemo-opuscar` altına indirir (proje dışı) — kullanıcı onayı. | skill-paketi (video) | `.agents/skills/lemo-opuscar/SKILL.md` · `bash -n scripts/setup.sh` |
| [omergocmen/anything2explainer](https://github.com/omergocmen/anything2explainer) | skill | proje | Konuyu seslendirmeli, altyazılı animasyon anlatımına çevirir. **Sınır:** Python (edge-tts, numpy, pillow, scipy); FFmpeg. | skill-paketi (video) + python-venv | `.agents/skills/anything2explainer/SKILL.md` ve `template/` |
| [leodavincs/maskot](https://github.com/leodavincs/maskot) | CLI / skill | proje | 2B maskotu konuşturup sahneye koyar; Türkçe dudak senkronu; programatik videoda konuşan karakter katmanı olarak kullanılır. **Sınır:** Python 3.10+, FFmpeg, numpy/Pillow; MIT (örnekler MIT dışı). | python-venv + skill-paketi (video) | `maskot doctor` · `.agents/skills/maskot/SKILL.md` |

## 6. 3B Modelleme ve Teknik Simülasyon

Çıktısı 3B model/CAD dosyası, Three.js 3B nesnesi ya da etkileşimli mekanik simülasyon olanlar.

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) | CLI / MCP / kütüphane / skill | proje | Ajanlar için saf Rust başsız 3B modelleme motoru; başsız Blender'a bağımsız alternatif: B-rep, manifold CSG, bevel/shell/subdivision, deklaratif pipe dili; GLB, OBJ, STL, STEP ve 3MF dışa aktarım, GPU'suz PNG render ve SVG plan. **Sınır:** Node (npx/npm) veya Rust/Cargo; GPL-3.0-or-later; GPU gerekmez. | node-proje + skill-paketi | `.agents/skills/sculta/SKILL.md` · `npx -y sculta-3d --version` |
| [ahujasid/mcp-for-blender](https://github.com/ahujasid/mcp-for-blender) | MCP / eklenti | proje+makine | Seçilen LLM ile Blender 3B sahnesini kurma ve düzenleme; eskiden `blender-mcp`, PyPI paketi `mcp-for-blender`. **Sınır:** GPL-3.0; Blender kurulu ve eklenti Blender içinde etkin; resmî Blender Foundation ürünü değil. | makine (Blender eklentisi) + python-mcp | Proje MCP `tools/list` yanıtı · Blender içinde eklenti paneli görünür |
| [img2threejs/img2threejs](https://github.com/img2threejs/img2threejs) | skill | proje | Referans görselden animasyona hazır prosedürel Three.js kodu üretir. **Sınır:** Node; npm paketi; ağ. | skill-paketi (uc-boyut) | `.agents/skills/img2threejs/SKILL.md` |
| [elvarofficial/teardown](https://github.com/elvarofficial/teardown) | skill | proje | Makineleri sökülebilir 3B simülatöre ve videoya çevirir. **Sınır:** Node 20+, FFmpeg, Python 3, Playwright chromium; ağ. | skill-paketi (uc-boyut) + node-proje | `.agents/skills/teardown/SKILL.md` ve `sims/` · `node sims/build.mjs v8-live` |

## 7. Bağımsız Stüdyo ve Uygulamalar

> **Bu bölümdeki araçlar proje `.agents/skills` dizinine kopyalanmaz.** Normal bir kod projesinin içine beceri olarak gömülmeye uygun değildir; her biri kullanıcı tarafından **tek tek, ayrı dizinde bağımsız uygulama/stüdyo olarak kurulur** ve yalnız ihtiyaç anında kullanılır. Kod deposu bu araçları taşımaz; işler kendi çalışma dizininde yapılır (ör. tasarım web kodu reposu dışında, kendi tasarım dizininde), **yalnız final çıktılar repoya verilir**. Proje standardına uymayanlar (OpenMontage'ın 700+ becerisi, craft-anything'in masaüstü uygulaması) özellikle bu yüzden ayrı tutulur.

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [calesthio/OpenMontage](https://github.com/calesthio/OpenMontage) | stüdyo / CLI | makine | 12 üretim hattı ve 700+ ajan becerisi/üretim bilgisi dosyasıyla ajanı tam video üretim stüdyosuna çevirir. **Kritik sınır:** Kendi izole klasöründe bağımsız çalışır; proje `.agents/skills` içine kurulursa diğer becerileri boğar. AGPL-3.0; Python 3.10+, Node 18+, FFmpeg, make; ağ. | proje-kopya (izole klasör) | Kendi klasöründe kurulum betiği hatasız biter · bir üretim hattı örnek çıktısı üretir |
| [storytold/craft-anything](https://github.com/storytold/craft-anything) | masaüstü uygulama | makine | Yazılımın çalışmasını inceleyip ajanla kendi sürümünü kurmayı sağlayan Rust uygulaması; 320 araç. **Kritik sınır:** Ajan becerisi değildir; `.agents/skills` içine kopyalanmaz. Apache-2.0; erken alfa; Rust 1.97+ ile `cargo run --release` derlenip bağımsız masaüstü uygulaması olarak açılır. | makine (cargo derleme) | Uygulama açılır · `craft-anything-cli --version` · `doctor` |
| [aravindev/inkscape_mcp](https://github.com/aravindev/inkscape_mcp) | MCP / bağımsız uygulama | proje+makine | Ajanın Inkscape'i canlı pencereyle ya da başsız CLI ile sürmesi; vektör çizimi, efekt, dışa aktarma ve belge sorgusu MCP araçlarıyla. **Kritik sınır:** Beceri değildir; Inkscape'in kendisi makinede bağımsız uygulama olarak kurulur ve MCP sunucusu ona bağlanır, proje `.agents/skills` içine kopyalanmaz. Yalnız tasarım gerektiğinde ayrı tasarım dizininde kullanılır, final çıktılar kod reposuna verilir. MIT; Inkscape kurulu (1.4.4 ile sınanmış); PyPI paketi `inkscape-mcp`; Python. | python-venv + python-mcp | Proje MCP listesinde `inkscape_mcp` · `tools/list` ve `diagnostics` içinde köprü yeniden başlatma gerektirmez |
| [JuneYaooo/rea-video](https://github.com/JuneYaooo/rea-video) | skill / CLI | makine | Videoyu sahne sahne analiz eder, çekim türünü kanıtla ayırır ve kodla yeniden çekim planı çıkarır. **Kritik sınır:** Analiz işi kod reposunda yapılmaz; araç kendi çalışma dizininde tek başına kurulur, yalnız çıkarılan plan/çıktı repoya verilir. Python 3.10+, FFmpeg, Apache-2.0; OCR eki; isteğe bağlı Gemini/Doubao. | python-venv | `rea-video prefs` yanıtı · kendi dizininde `SKILL.md` |
| [guillaumemeyer/watermarks-remover](https://github.com/guillaumemeyer/watermarks-remover) | skill + servis | makine | Kendi içeriğinizdeki çok satıcılı AI provenans izlerini kaldırır: görünmez Unicode katmanı, istatistiksel metin filigranı için yeniden yazım ve dosya metadata katmanı (C2PA/EXIF/XMP; görsel, belge, ses ve video dosyaları). **Kritik sınır:** Beceri ve servis birlikte tek paket olarak ayrı dizinde kurulur, projeye kopyalanmaz; temizlenmiş çıktılar repoya verilir. MIT; yalnız kendi içeriğiniz için; Python 3.10+ stdlib servis HTTP üzerinden çalışır, beceri kodu servise devreder. | python-venv (servis) | Kendi dizininde `remove-ai-marks/SKILL.md` · servis ayağa kalkar |
| [yucezerey/turkish-anti-ai-skill](https://github.com/yucezerey/turkish-anti-ai-skill) | skill | makine | Türkçe metindeki AI izlerini, çeviri kokusunu ve TDK hatalarını temizler. **Kritik sınır:** Tek başına ayrı dizinde kurulur; temizlenecek metinler repoda tutulmaz, yalnız temizlenmiş metin repoya geri verilir. MIT. | skill-paketi | Kendi dizininde `SKILL.md` · `scripts/detect_tr_ai.py` |

## Paketler

Beceri paketi manifestleri `paketler/` altındadır. Beceri içermeyen bölümler (Hareket ve Animasyon, Bağımsız Stüdyo ve Uygulamalar) paket manifesti almaz; bu satırlar katalogdaki strateji sınıfıyla kurulur. Bölüm-paket eşlemesi ve manifest biçimi: [paketler/README.md](paketler/README.md).
