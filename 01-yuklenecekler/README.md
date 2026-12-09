---
description: "Sürekli aktif yüklenen araç kataloğu: zorunlu çekirdek ve kurulumda onaylanan opsiyonel MCP, CLI ve beceri listesi."
version: "v202612091616"
---

# Ajan Araçları Kataloğu

> Kaynak: kullanıcı notları ve resmî depo/sayfa açıklamaları
> Sade bağlantı listesi: [linkler.md](linkler.md)
> Bu katalogdaki **çekirdek** araçlar ve beceriler kurulum kapsamındaki bütün ajanlarda **sürekli aktif** olarak kurulur. **Opsiyonel paketler** bölümündeki altı paket kurulum planında tek soruyla önerilir: onaylanan paket çekirdek satırlarla aynı kuralla global ve sürekli etkin kurulur, onaylanmayan hiç kurulmaz. Kurulum ayrıntıları [envanter.md](envanter.md) dosyasındadır. Kurulum ve güncelleme yalnız bu dizin içindir; `02-proje-yuklenecekler/` kullanıcıya özel manuel havuzdur.

## Kod zekâsı, yöntem ve inceleme

- https://github.com/upstash/context7 - Kütüphane ve framework dokümantasyonunu sürüm bazlı MCP üzerinden vererek uydurma API kullanımını engelleyen platform.
- https://github.com/trailhq/Trail-Code - Ajan için kendi öğrenme katmanı olan kod zekâsı aracı (0.30.5): tree-sitter ile dosya, fonksiyon ve çağrı grafiğinden oluşan harita kurar (model ve anahtar gerektirmez, kod değişince kendini tazeler); `.trail/learnings/` altındaki koda bağlı karar kayıtlarını (`touches`) görev başında ajana getirir ve `trail check` ile commit'i bu kararlara karşı denetler. MCP yerine CLI + yerel araç köprüsü (`trail`) + proje `AGENTS.md` bölümü olarak kullanılır (MIT).
- https://github.com/mksglu/context-mode - Araç çıktısını sandbox'ta filtreleyip bağlamı hafifleten bağlam sıkıştırma MCP sunucusu (üretici iddiası: %98'e varan azaltma). Yalnız büyük dış çıktı/log için kullanılır; hook olarak kurulmaz.
- https://github.com/oraios/serena - Dil sunucuları (LSP) üzerinden anlamsal arama, sembol düzeyinde okuma, düzenleme ve refactor yapan MCP araç seti (sabit 2.1.0); 40+ dil (PHP, Python, Rust, TypeScript, JavaScript, CSS/SCSS, Vue, Svelte dahil) destekler (GPL-3.0-or-later çekirdek, SolidLSP MIT).
- https://github.com/redhat-et/ripwire - Kodlama ajanları için sıfır bağımlılıklı C++23 CLI (0.7.0): depoyu okumadan `--for` ile doğru dosyaları bulur, blast radius ve çalıştırılacak testleri çıkarır, `--edit-check`/`--quality-delta`/`--test-gate` ile kalite kapısı kurar; CLI + beceri + yerel araç köprüsü (`ripwire`) olarak kurulur, hook ve ayrı MCP sunucusu kurulmaz (Apache-2.0).
- https://github.com/ChromeDevTools/chrome-devtools-mcp - Ajanların Chrome'u MCP üzerinden kontrol etmesini, DOM ve ağ trafiğini denetlemesini sağlayan resmî Chrome DevTools aracı (1.15.0) ve tarayıcı katmanının ana yapısı. Ajanlar yalnız kullanıcının ayırdığı Chrome'u ve o Chrome'un kendi profilini kullanır; kullanıcının kişisel Chrome'u hiç başlatılmaz, bağlanılmaz, kapatılmaz. Denetçi (`araclar/tarayici/tarayici.mjs`) ayrılan Chrome'u uzaktan hata ayıklama portuyla başlatır ya da çalışan örneği benimser; `sarmala.mjs` gecikmeli köprüden `--browserUrl` ile bağlanır. Eşzamanlı ajanlar varsayılan olarak aynı örneği paylaşır.
- https://github.com/browser-use/jev-ultrafast - Dinamik, indekslenmiş eylem uzayıyla çalışan tarayıcı ajanı (`jev` yerel denetçisi + `jev_ultrafast` Python kitaplığı + `browser-harness` CLI; MIT, Python ≥3.12, `browser-harness` 0.1.13). `chrome-devtools` için destekleyici hızlı otomasyon gücüdür: yalnız `tarayici.mjs ac --sahib jev` ile alınan örnek üzerinden `BU_CDP_URL` ile bağlanır. Sayfa metni ve yazılan değerler TypeSafe/metin modeli API'sine gittiği için kişisel/gizli veri ve parola içeren sayfada kullanılmaz.
- https://github.com/GoogleChrome/modern-web-guidance - Google Chrome, Microsoft Edge, Mozilla Firefox ve MDN ekiplerinin birlikte yürüttüğü, güncel web platformu uzmanlığını ve Baseline uyumluluk verisini kodlama ajanına taşıyan beceri takımı: `modern-web-guidance` (209 Markdown kılavuz + yerel CLI `search`/`retrieve`/`legacy-scan`) ve `chrome-extensions` (Manifest V3) becerileri (Apache-2.0).
- https://github.com/mattpocock/skills - Matt Pocock'un günlük mühendislik akışından derlediği 40 becerilik koleksiyon: `grill` ve `grilling` ile gereksinim netleştirme, alan sözlüğü ve ADR, TDD, kod incelemesi, triage, spec/bilet akışı ve prototip üretimi (MIT).
- https://github.com/DietrichGebert/ponytail - Ajanı "odadaki en tembel kıdemli geliştirici" gibi düşündürerek üçüncü parti paket ve aşırı mühendislik yerine en küçük çözümü seçtiren YAGNI becerisi.
- https://github.com/tt-a1i/simplify-codebase - Kod tabanındaki gereksiz soyutlama ve karmaşıklığı davranışı bozmadan kanıtlayıp temizleyen analiz becerisi.
- https://github.com/spgroupenerji/skills - SP GROUP ajan yeteneklerinin deposu; mimari, tasarım, görsel tedarik, fatura/teklif ve medya becerilerini içerir.
- https://github.com/alibaba/open-code-review - Deterministik kurallar ile LLM ajanını birleştirerek satır bazlı hata ve güvenlik açığı (NPE, thread-safety, XSS, SQL injection) tespit eden inceleme aracı.

## Tasarım ve arayüz

- https://github.com/pbakaus/impeccable - Ajanın ürettiği jenerik "AI slop" tasarımı deterministik dedektör kurallarıyla yakalayan, tarayıcıda canlı yineleme yaptıran tasarım kılavuzu ve becerisi.
- https://github.com/nutlope/hallmark - Together AI'nin tasarım becerisi: 50 temalı malzeme kataloğundan üç tema seçip sayfayı ziyaretçinin işine göre kurar, sonucu gerçek tarayıcıda makine üretimi izlerine karşı lint eder.
- https://github.com/emilkowalski/skills - Vercel ve Linear deneyimine dayanan tasarım ve animasyon becerileri; easing, gölge ve native his kararlarını iyileştirir.
- https://github.com/meodai/skill.color-expert - Renk bilimi için ajan becerisi: renk uzayları, APCA/WCAG erişilebilirliği, palet üretimi, pigment karışımı ve tarihsel renk kuramını kapsayan 180'den fazla referans dosyası.

## Ofis, belge, temizlik ve güvenlik

- https://github.com/yucezerey/turkish-anti-ai-skill - Türkçe metindeki yapay zekâ izlerini (translationese, TDK hataları, cümle mimarisi) temizleyen Agent Skill ve humanizer; 3 çalışma modu, 4 referans dosyası ve deterministik Python dedektörü (`scripts/detect_tr_ai.py`), MIT (commit `2abf2ff`).
- https://github.com/guillaumemeyer/watermarks-remover - Çok üreticili AI köken izlerini kaldıran gizlilik odaklı uygulama ve ajan becerisi: görünmez Unicode, yeniden yazımla istatistiksel metin filigranı ve dosya üst verisi (`remove-ai-marks`, `clean-user-facing-text`) ile yerel HTTP hizmeti (`127.0.0.1:8765`).
- https://github.com/BehiSecc/VibeSec-Skill - Web uygulamalarında güvenli kod yazımı için "bug hunter" bakışı kazandıran beceri: erişim kontrolü ve IDOR, XSS, CSRF, istemci tarafı secret sızıntısı, açık yönlendirme, SSRF, güvensiz dosya yükleme, SQL enjeksiyonu, XXE, yol geçişi ve JWT güvenliği; Apache-2.0 lisanslı tek `SKILL.md` (`vibesec`).

## Opsiyonel paketler

Bu altı paket çekirdek kapsamda değildir. Kurulum planında tek soruyla önerilir: onaylanan paket çekirdek satırlarla aynı kuralla **global ve sürekli etkin** kurulur, onaylanmayan **hiç kurulmaz**. Seçim yoksa varsayılan kurulmamaktır. Kurulum yeri global ortamdır; `02-proje-yuklenecekler/` gibi projeye kurulmaz.

- https://github.com/iOfficeAI/OfficeCLI - Word, Excel ve PowerPoint belgelerini tek ikiliyle okuyup düzenleyen, HTML/PNG render ile görsel denetim döngüsünü kapatan Apache-2.0 CLI/MCP (1.0.163).
- https://github.com/docling-project/docling-mcp - PDF, taranmış belge ve karmaşık tabloları yerel OCR ile yapılandırılmış Markdown'a çeviren MCP sunucusu (3.5.1, MIT); büyük belgelerde anchor-first okuma (özet → arama → tek öğe) tercih edilir.
- https://github.com/obsidianmd/obsidian-skills - Obsidian'ın resmî ajan becerileri: Obsidian Flavored Markdown, Bases, JSON Canvas, CLI, Headless, Defuddle ve Knap için yedi beceri (MIT, 1.2.3).
- https://github.com/aravindev/inkscape_mcp - Inkscape'i canlı veya headless süren 8 araçlı MCP sunucusu (2.0.0, MIT): SVG/vektör düzenleme, boolean, analiz, extension ve PNG rasterize.
- https://github.com/ahujasid/mcp-for-blender - Blender'ı MCP üzerinden ajana bağlayan sunucu ve eklenti (2.4.1): istemli 3B modelleme, sahne kurma ve manipülasyon (`DISABLE_TELEMETRY: "true"`).
- https://github.com/heygen-com/hyperframes - HTML, CSS ve medyayı deterministik MP4'e çeviren açık kaynak video üretim çatısı; CLI ve ajan becerileriyle çalışır.

## Yerel altyapı

- [Yerel araç köprüsü](arac-rolleri.md) - ripwire ve Trail-Code'u tek MCP yüzeyinde toplayan sıfır bağımlılıklı yerel köprü: 3 kaba araç (`yerel_durum`, `ripwire`, `trail`), code-mode modülü (`araclar.mjs`) ve ZCode talimat kancası (`--talimat`).

Araç rolleri, olay ve depo sahipliği: [arac-rolleri.md](arac-rolleri.md). Hafıza katmanları ve saklama: [hafiza-politikasi.md](hafiza-politikasi.md).
