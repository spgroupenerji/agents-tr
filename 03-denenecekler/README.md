---
description: "Denenmemiş ya da zorunlu katalogdan çıkarılmış araç, servis ve kaynak listeleri."
version: "v202612120538"
---

# Denemediklerim

> Sade bağlantı listesi: [linkler.md](linkler.md)

## 1. Ajan Altyapısı, Model ve Bağlam Yönetimi

| Repo | Tür | Rol | Kurulum | Durum |
| --- | --- | --- | --- | --- |
| [headroomlabs-ai/headroom](https://github.com/headroomlabs-ai/headroom) | MCP | Araç çıktısı, log ve RAG parçalarını LLM'e ulaşmadan sıkıştırır; kütüphane, proxy ve MCP sunucusu olarak çalışır (henüz denenmedi). | — | denenecek |
| [tashfeenahmed/freellmapi](https://github.com/tashfeenahmed/freellmapi) | — | 34 ücretsiz LLM sağlayıcısını tek `/v1` uç noktasında toplayan geçit; akıllı yönlendirme, otomatik yedekleme ve şifreli anahtar saklama sunar. | — | denenecek |
| [decolua/9router](https://github.com/decolua/9router) | — | Claude Code, Codex, Cursor, Cline gibi araçları 40+ ücretsiz sağlayıcıya bağlayan yönlendirici; otomatik yedekleme ve token tasarrufu. | — | denenecek |
| [HKUDS/CLI-Anything](https://github.com/HKUDS/CLI-Anything) | CLI | Grafik arayüzlü yazılımların kodunu analiz edip ajanların doğrudan kullanabileceği CLI araçlarına dönüştürür. | — | denenecek |
| [vercel-labs/agent-desktop](https://github.com/vercel-labs/agent-desktop) | CLI | Ajanlara ekran görüntüsü ve piksel eşleme olmadan bilgisayar kullanımı veren CLI ve C kütüphanesi: masaüstü uygulamasının erişilebilirlik ağacını referanslı JSON olarak okur, ajandaki döngü tıklama/yazmayı bu referanslarla yürütür; macOS, Windows ve Linux (Apache-2.0, Vercel Labs). | — | denenecek |
| [microsoft/TokenEconomizer](https://github.com/microsoft/TokenEconomizer) | MCP | Kodlama ajanlarının maliyetini deneyimden öğrenerek düşüren eklenti: mikro-beceriler, kullanılmayan araçları budama ve hata döngüsü müdahalesi; Claude Code, Codex, Copilot CLI, Pi ile deneysel opencode/Cursor/Grok/Hermes/Antigravity destekler; DSH ve ZCode desteklenmediği, Antigravity desteği yalnız deneysel/sınırlı olduğu için aday havuzda (Apache-2.0, Microsoft Research); denenirse zorunlu katalogdaki Trail-Code MCP'sini kapatmaması için `te config set toolprune=propose --global`. | — | denenecek |
| [DeusData/codebase-memory-mcp](https://github.com/DeusData/codebase-memory-mcp) | MCP | Geliştiriciler ve ajanlar için yerel kod zekâsı: kodu, dokümanları ve altyapıyı kalıcı bir grafikte birleştirir; CBM Lens, MCP araçları, ajan entegrasyonları ve değişime duyarlı test seçimi sunar (MIT). | — | denenecek |
| [kage-core/Kage](https://github.com/kage-core/Kage) | MCP | Kodlama ajanları için kalıcı ve doğrulanmış hafıza: kararları, runbook'ları ve hata kök nedenlerini depoda Google Open Knowledge Format'ında düz Markdown olarak tutar, her hatırayı gerçek kodla doğrular ve git üzerinden ekiple paylaşır; MCP sunucusu `npx -y @kage-core/kage-graph-mcp install` ile kurulur (GPL-3.0). | `npx -y @kage-core/kage-graph-mcp install` | denenecek |
| [garrytan/gstack](https://github.com/garrytan/gstack) | — | Ajan yazımı kodu güvenle teslim etmek için inceleme, QA, yıkıcı komut koruması ve kanıt taşıyan PR akışı; Claude Code ve diğer kodlama ajanları için (TypeScript, MIT, ~143 bin yıldız; henüz denenmedi). | — | denenecek |
| [PaddlePaddle/PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) | MCP | PDF ve görselleri LLM'e hazır yapılandırılmış JSON/Markdown'a çeviren OCR/doküman ayrıştırma araç seti: PP-OCRv6 50 dili (46 Latin alfabesi) tek modelde kapsar, PP-StructureV3 tablo/metin koordinatları ve Markdown üretir, PaddleOCR-VL 0,9B 109 dili destekler; Türkçe kapsamı resmî listede açık değil (doğrulanmalı), resmî MCP yok, PaddlePaddle runtime ister; envanterdeki Docling/RapidOCR ile aynı rolde olduğundan Türkçe taranmış PDF'te karşılaştırma yapılmadan kurulmaz (3.7.0, Apache-2.0; henüz denenmedi). | — | denenecek |

## 2. Beceri, Prompt ve Hazır Araç Depoları

| Repo | Tür | Rol | Kurulum | Durum |
| --- | --- | --- | --- | --- |
| [prompt-motion.com](https://prompt-motion.com) | skill | Claude Opus 5.5 ile üretilmiş motion videolarının prompt ve becerilerini kategorilere ayıran koleksiyon sitesi (ürün arayüzü, kinetik tipografi, partikül, grafik, müzik vb.). | — | denenecek |
| [nidhinjs/prompt-master](https://github.com/nidhinjs/prompt-master) | skill | Claude için prompt yazma becerisi: her yapay zekâ aracına doğru istemi kurar, bağlam ve hafızayı korur. | — | denenecek |
| [f/prompts.chat](https://github.com/f/prompts.chat) | site | Topluluktan prompt paylaşma ve toplama arşivi; kurum içinde kendi sunucunuzda barındırma seçeneği de var. | — | denenecek |
| [omergocmen/aislopmeter](https://github.com/omergocmen/aislopmeter) | MCP | Bir web sitesindeki jenerik yapay zekâ içeriğini puanlayıp adım adım düzelten MCP sunucusu ve CLI; Türkçe destekli. | — | denenecek |
| [kaankiziltug/logo-design-skill](https://github.com/kaankiziltug/logo-design-skill) | CLI | Claude, Gemini CLI, Codex gibi ajanlara logo tasarım disiplini kazandıran beceri; 1.400'den fazla logo referansı, SVG üretimi ve test araçları içerir. | — | denenecek |
| [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | — | Karpathy'nin LLM kodlama tuzakları gözlemlerinden türetilmiş tek `CLAUDE.md` dosyası; Claude Code davranışını düzeltir. | — | denenecek |
| [Mahanaicoach/google-maps-scraper-kit](https://github.com/Mahanaicoach/google-maps-scraper-kit) | skill | Yerel Docker'da çalışan ücretsiz Google Maps kazıyıcı; telefon, e-posta, web sitesi ve sosyal hesapları CSV'ye aktarır, Claude Code becerisi içerir. | — | denenecek |
| [vercel-labs/skills](https://github.com/vercel-labs/skills) | CLI | Ajan becerileri ekosisteminin resmî CLI'ı (`npx skills`); 80'den fazla ajanın beceri dizinine kurulum, güncelleme, listeleme ve kaldırma yapar, skills.sh dizininden arama sunar. | `npx skills` | denenecek |
| [affaan-m/ecc](https://github.com/affaan-m/ecc) | skill | Ajan çatısı işletim sistemi: 71 ajan, 314 beceri, hook, kural, hafıza ve AgentShield güvenlik taramasını Claude Code, Codex, OpenCode, Cursor ve Gemini için tek çatıda toplar; `ecc@ecc` eklentisi veya `ecc-universal` npm paketiyle kurulur (henüz denenmedi). | — | denenecek |
| [promptfoo/promptfoo](https://github.com/promptfoo/promptfoo) | CLI | LLM istemlerini, ajanları ve RAG'leri test eden; kırmızı takım/sızma testi taraması ve model karşılaştırması yapan açık kaynak CLI; bildirimsel YAML yapılandırması ve CI/CD entegrasyonu sunar (henüz denenmedi). | — | denenecek |
| [hardikpandya/stop-slop](https://github.com/hardikpandya/stop-slop) | skill | Düzyazıdaki yapay zekâ izlerini silen tek dosyalık beceri; İngilizce metin için (MIT, ~19 bin yıldız; henüz denenmedi). | — | denenecek |
| [AgriciDaniel/claude-ads](https://github.com/AgriciDaniel/claude-ads) | skill | Claude Code için ücretli medya operasyonları becerisi: 12 reklam platformunda kaynak temelli denetim, deterministik bulgular, sürümlü JSON raporları ve yetki kapılı hesap değişiklikleri (Python, MIT; henüz denenmedi). | — | denenecek |
| [Leonxlnx/earshot](https://github.com/Leonxlnx/earshot) | — | Kodlama ajanları için ses efekti üreteci: doğal dille istenir, CPU'da kodla ses üretir, ses modeli kullanmaz (Python, MIT; henüz denenmedi). | — | denenecek |
| [openaccountants/openaccountants](https://github.com/openaccountants/openaccountants) | MCP | AI için açık vergi becerileri: 190+ ülke ve eyalet için 2.000+ beceri, her rakam kanun kaynağına bağlı; ChatGPT, Claude, Cursor ve MCP istemcilerinde çalışır (AGPL-3.0; henüz denenmedi). | — | denenecek |

## 3. Katalog ve Liste Kaynakları

| Repo | Tür | Rol | Kurulum | Durum |
| --- | --- | --- | --- | --- |
| [public-apis/public-apis](https://github.com/public-apis/public-apis) | site | Kategori kategori ücretsiz API'lerin ortak listesi; yeni bir servis ararken ilk bakılacak yer. | — | denenecek |
| [sindresorhus/awesome](https://github.com/sindresorhus/awesome) | — | Hemen her konuda "en iyiler" listelerinin dizini; alt listelere açılan ana kapı. | — | denenecek |
| [morluto/awesome-reverse-engineering](https://github.com/morluto/awesome-reverse-engineering) | — | İkili dosya, uygulama, firmware, dosya formatı ve protokol çözümleme araçlarıyla öğrenme kaynaklarının seçilmiş listesi. | — | denenecek |
| [chatwoot/chatwoot](https://github.com/chatwoot/chatwoot) | site | Intercom, Zendesk ve Salesforce Service Cloud'a açık kaynak alternatif müşteri destek platformu: canlı sohbet, e-posta ve WhatsApp/Telegram gibi kanalları tek gelen kutusunda toplar; Docker imajıyla PostgreSQL ve Redis üzerinde kendi sunucunuzda barındırılır (çekirdek MIT, `enterprise/` dizini ayrı ticari lisans — GitHub lisansı NOASSERTION). | — | denenecek |
| [grafana/grafana](https://github.com/grafana/grafana) | — | Metrik, log ve izleri Prometheus, Loki, Elasticsearch, InfluxDB, PostgreSQL gibi kaynaklardan sorgulayıp pano, uyarı ve paylaşılabilir görselleştirmeler üreten açık kaynak gözlemlenebilirlik platformu; Docker veya ikili dosyayla kendi sunucunuzda çalışır (AGPL-3.0). | — | denenecek |

## 4. Hazır Uygulama ve Servisler

| Repo | Tür | Rol | Kurulum | Durum |
| --- | --- | --- | --- | --- |
| [OpenCut-app/OpenCut](https://github.com/OpenCut-app/OpenCut) | — | CapCut'a açık kaynak alternatif olarak konumlanan video düzenleyici. | — | denenecek |
| [gitdiagram.com](https://gitdiagram.com/) | site | Bir GitHub deposunu etkileşimli mimari çizime ya da kısa anlatım videosuna çeviren site. | — | denenecek |
| [whatships.com](https://whatships.com/) | — | X'te paylaşılan 2.000'den fazla startup lansman videosunu orijinal gönderilere bağlayarak listeleyen dizin. | — | denenecek |
| [mcp.orphex.co](https://mcp.orphex.co/?utm_source=orphex.co&utm_medium=referral) | MCP | Dijital pazarlama bütçe ve teklif yönetimini Claude, ChatGPT ve Copilot üzerinden otomatikleştiren MCP servisi. | — | denenecek |
| [MG1937/ASC](https://github.com/MG1937/ASC) | — | R8 derleyici optimizasyonunu decompiler ilkesi olarak kullanan hızlı ve hafif Android APK çözücü; ajanlar ve mobil araştırmacılar için tasarlandı, Rust sürümü (rust_ASC) 16 iş parçacığıyla 383 MB'lık APK'yı 4 saniyede açıyor (üretici iddiası). | — | denenecek |
| [sherlock-project/sherlock](https://github.com/sherlock-project/sherlock) | CLI | Bir kullanıcı adını 400+ sosyal ağda arayarak hesap izi çıkaran Python OSINT/CTI CLI'ı; Docker, pipx/pip veya uv ile kurulur, bulunan hesapları dosyaya yazar (MIT). | — | denenecek |
| [Anil-matcha/Open-Generative-AI](https://github.com/Anil-matcha/Open-Generative-AI) | site | 800+ modelle (Flux, Midjourney, Kling, Sora, Veo) çalışan, kendi sunucunda barındırılan AI görsel/video stüdyosu; içerik filtresi yok (JavaScript, MIT; henüz denenmedi). | — | denenecek |
| [Channel-Wise/outreach-wise](https://github.com/Channel-Wise/outreach-wise) | — | Kendi sunucunda çalışan minimal soğuk e-posta aracı: Google Sheets girdi, Gmail çıktı (Python, MIT; düşük benimsenme, ~12 yıldız; henüz denenmedi). | — | denenecek |
| [JXUE0/opencut-controller](https://github.com/JXUE0/opencut-controller) | MCP | OpenCut video editörünü MCP üzerinden yöneten topluluk sunucusu (proje, medya, zaman çizelgesi, aktarma; 161 araç). Yamalı OpenCut-classic editörü yerelde açık olmalı. 2026-12-03'te zorunlu katalogdan çıkarıldı; ihtiyaç halinde `npm i -g opencut-controller@1.31.0` ve MCP girdisi `{command: <node mutlak yolu>, args: [<npm genel kökü>/opencut-controller/dist/index.js]}`. | `npm i -g opencut-controller@1.31.0` | denenecek |
| [edithatogo/krita-cli](https://github.com/edithatogo/krita-cli) | MCP | Krita'yı 44 MCP aracıyla boyama, katman, seçim ve filtre işlerine açan CLI + pykrita eklentisi (krita-cli 1.0.1, MCP 4.2.1, MIT); eklenti `%APPDATA%\krita\pykrita` altına kopyalanır ve "Krita MCP Bridge" etkinleştirilir. 2026-12-03'te zorunlu katalogdan çıkarıldı; ihtiyaç halinde `uv tool install krita-cli==1.0.1` ve MCP girdisi `{command: <krita-cli Python yolu>, args: [-m, krita_mcp.server], env: {KRITA_URL: <krita köprü adresi; varsayılan 127.0.0.1:5678>}}`. | `uv tool install krita-cli==1.0.1` · `{command: <krita-cli Python yolu>, args: [-m, krita_mcp.server], env: {KRITA_URL: <krita köprü adresi; varsayılan 127.0.0.1:5678>}}` | denenecek |
| [arjun988/blender-skills](https://github.com/arjun988/blender-skills) | MCP | Cursor, Claude Code, Kiro ve Codex için 94 uzman Blender becerisi: blockout'tan motor ihracına üretim hattı; `blender-director` isteği modelleme, UV, materyal, rigging, LOD ve export becerilerine yönlendirir, adımlar Blender MCP üzerinden Blender'da yürütülür (MIT). 2026-12-03'te zorunlu katalogdan çıkarıldı; ihtiyaç halinde `git clone --depth 1` + `.claude/skills/` altındaki beceri klasörlerini skill dizinine kopyala; önkoşul `02-proje-yuklenecekler/` kataloğundaki mcp-for-blender'ın projeye kurulu olması. | `git clone --depth 1` | denenecek |
| [Acly/krita-ai-diffusion](https://github.com/Acly/krita-ai-diffusion) | — | Krita içinde üretken yapay zekâ ile görsel üretme, inpaint/outpaint ve canlı boyama eklentisi: Flux 2, Z-Image, Stable Diffusion ve düzenleme modelleri, ControlNet, IP-Adapter, bölge istemleri ve iş kuyruğu; yerel ComfyUI arka ucu veya bulut, Krita 5.2+, GPL-3.0. Kurulum: release ZIP'ini Krita'da Tools ▸ Scripts ▸ Import Python Plugin from File ile yükle, yeniden başlat, Settings ▸ Dockers ▸ AI Image Generation; yerel üretim için ≥6 GB VRAM önerilir. | release ZIP'ini Krita'da Tools ▸ Scripts ▸ Import Python Plugin from File ile yükle, yeniden başlat, Settings ▸ Dockers ▸ AI Image Generation | denenecek |
| [eyaprak/skills](https://github.com/eyaprak/skills/tree/main/hyperframes-studio) | skill | HyperFrames ile 16:9 açılış hook'u, 9:16 Shorts veya animasyonlu slidedeck üreten hepsi bir arada studio; koyu tema, tek marka rengi ve self-hosted Manrope + JetBrains Mono fontlarla oynatılabilir kompozisyon çıkarır. 2026-12-03'te zorunlu katalogdan çıkarıldı; ihtiyaç halinde `git clone --depth 1 <eyaprak/skills>` + `hyperframes-studio/` klasörünü skill dizinine kopyala. | `git clone --depth 1 <eyaprak/skills>` | denenecek |
| [every-app/open-seo](https://github.com/every-app/open-seo) | skill | Semrush ve Ahrefs'e açık kaynak alternatif; anahtar kelime araştırması, site denetimi ve geri bağlantı analizi. 2026-12-06'da zorunlu katalogdan çıkarıldı: barındırma gerektiren site; ihtiyaç halinde Docker Compose veya Cloudflare'e tek komut dağıtım (README Self-Hosting), beceriler `npx skills add every-app/open-seo`. | `npx skills add every-app/open-seo` | denenecek |

## 5. Ön Yüz, Tasarım ve Performans Araçları

| Repo | Tür | Rol | Kurulum | Durum |
| --- | --- | --- | --- | --- |
| [lenis.dev](https://lenis.dev/) | kütüphane | Hafif ve performanslı yumuşak kaydırma kütüphanesi; JavaScript, React ve Vue ile yatay kaydırma, sonsuz kaydırma ve scroll snapping destekler. | — | denenecek |
| [spline.design](https://spline.design/) | — | Tarayıcıda çalışan ücretsiz 3B tasarım aracı; ekip ve ajanlar aynı sahnede modelleme, animasyon ve etkileşimli 3B çıktı üretir. | — | denenecek |
| [pagespeed.web.dev](https://pagespeed.web.dev/) | veri | Google PageSpeed Insights: sayfa hızı ve Core Web Vitals ölçümü; laboratuvar ve gerçek kullanıcı verisini birlikte verir. | — | denenecek |
| [svgl.app](https://svgl.app/) | kütüphane | Popüler marka ve teknolojilerin logolarını SVG olarak arayıp kopyalamayı sağlayan logo kütüphanesi; açık ve koyu tema sürümleri vardır. | — | denenecek |
| [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | skill | GSAP'in resmî AI becerileri; zaman çizelgesi ve animasyonu doğru API ile kullandırır. 2026-12-03'te zorunlu katalogdan çıkarıldı; ihtiyaç halinde `npx skills add greensock/gsap-skills` ya da `/plugin marketplace add greensock/gsap-skills`. | `npx skills add greensock/gsap-skills` | denenecek |
| [meta/astryx](https://github.com/meta/astryx) | CLI | Meta'nın açık kaynak tasarım sistemi: React 19 + StyleX üzerinde 150+ erişilebilir bileşen, tema paketleri ve `astryx` CLI'ı; CLI bileşen dokümanı, şablon, token ve codemod işlerini insan ve ajanın aynı JSON API'den kullanmasını sağlar (MIT, beta). 2026-12-03'te zorunlu katalogdan çıkarıldı; ihtiyaç halinde `npm i -g @astryxdesign/cli` (0.7.17; Node 22.13+) + proje içi `npm install @astryxdesign/core @astryxdesign/theme-neutral @stylexjs/stylex`. | `npm i -g @astryxdesign/cli` · `npm install @astryxdesign/core @astryxdesign/theme-neutral @stylexjs/stylex` | denenecek |

## 6. API Tersine Mühendislik ve Site→API Araçları

Bir sitenin kendi ağ isteklerinden API istemcisi veya çağrılabilir HTTP API üretmek gerektiğinde buraya bak; katalog ve liste kaynakları §3'te, hazır servisler §4'tedir.

| Repo | Tür | Rol | Kurulum | Durum |
| --- | --- | --- | --- | --- |
| [kalil0321/reverse-api-engineer](https://github.com/kalil0321/reverse-api-engineer) | MCP | Bir siteyi gezerek (ya da ajan gezdirmesiyle) ağ trafiğini HAR olarak yakalayan, yapılandırılmış modelle gerçek uç noktaları okuyup Python, JavaScript, TypeScript, Go, Java, C#, PHP, Ruby, C ve PowerShell'de tipli API istemcisi üreten CLI; agent mode mevcut Playwright/Chrome DevTools MCP'sini veya Vercel `agent-browser` CLI'ı kullanır, manual mode yerel Playwright ister (MIT, Python 3.11+; `uv tool install reverse-api-engineer`, ajan becerisi `npx skills add kalil0321/reverse-api-engineer`). | `uv tool install reverse-api-engineer` · `npx skills add kalil0321/reverse-api-engineer` | denenecek |
| [goodnight000/api-anything](https://github.com/goodnight000/api-anything) | MCP | Sitesi olmayan API'yi ajanın kendisi öğrenir: sitenin kendi sayfasının gönderdiği isteği bir kez yakalar, çerez/token temizleyerek paylaşılan kataloğa yazar ve sonraki ajanlara tek HTTP isteğiyle JSON döndürür; site değişince kendini onarır. `npx -y api-anything setup` MCP sunucusunu ve becerisini algıladığı ajanlara bağlar (Claude Code, Codex, Cursor, Claude Desktop, Gemini CLI, VS Code), `setup --local-only` her şeyi yerelde tutar (MIT; Node ≥22.13). | `npx -y api-anything setup` · `setup --local-only` | denenecek |
