---
description: "Sürekli aktif yüklenen araç kataloğu: zorunlu çekirdek, Windows'a özgü çekirdek ve kurulumda onaylanan opsiyonel MCP, CLI ve beceri listesi."
version: "v202612151313"
---

# Ajan Araçları Kataloğu

> Kaynak: kullanıcı notları ve resmî depo/sayfa açıklamaları
> Sade bağlantı listesi: [linkler.md](linkler.md)
> Bu katalogdaki **çekirdek** araçlar ve beceriler kurulum kapsamındaki bütün ajanlarda, **çekirdek-windows** satırları yalnız Windows 10/11'de **sürekli aktif** olarak kurulur. **Sürekli aktif**, sunucunun bağlı ve etkin olmasıdır; platform yerel ertelemeyi destekliyorsa araç şemaları her istekte gönderilmez, yalnız çağrı anında yüklenir ([platformlar.md](../platformlar.md)). **Opsiyonel paketler** bölümündeki yedi paket kurulum planında tek soruyla önerilir: onaylanan paket çekirdek satırlarla aynı kuralla global ve sürekli etkin kurulur, onaylanmayan hiç kurulmaz. Kurulum ayrıntıları [envanter.md](envanter.md) dosyasındadır. Kurulum ve güncelleme yalnız bu dizin içindir; `02`–`08` proje dizinleri kullanıcıya özel manuel havuzlardır.

## Katalog ekleme denetimi

`01-yuklenecekler/` kataloğuna yeni satır eklemek için bağlantı verildiğinde ajan satırı eklemeden önce iki denetimi yapar ve sonucu kullanıcıya tek cümleyle bildirir:

- **Kurulabilirlik:** Depo kurulabilir bir araç veya beceri sunuyor mu; türü, lisansı, platform desteği ve kurulum yöntemi nedir?
- **Dış servis ve API anahtarı:** Araç çalışmak için dış API anahtarı, hesap, abonelik veya harici servis istiyor mu; anahtar/hesap zorunlu mu, yoksa anahtarsız da çalışıyor mu?

Zorunlu dış API anahtarı ya da hesap gerektiren satır eklenmeden önce kullanıcıya açıkça uyarılır: "Bu araç dış API anahtarı/hesabı istiyor; anahtarsız çalışmıyor. Yine de `01-yuklenecekler/` kataloğuna ekleyelim mi?" Kullanıcı onayı olmadan satır eklenmez. Anahtar isteğe bağlıysa uyarıda bu ayrım yazılır. Bu kural katalog ekleme ve taşıma işlerinde her oturumda uygulanır; kurulum sırasındaki kimlik bilgisi davranışı `KURULUM.md` Aşama 3 adım 8'dedir.

## Kod zekâsı, yöntem ve inceleme

- https://github.com/upstash/context7 - Kütüphane ve framework dokümantasyonunu sürüm bazlı MCP üzerinden vererek uydurma API kullanımını engelleyen platform.
- https://github.com/trailhq/Trail-Code - Ajan için kendi öğrenme katmanı olan kod zekâsı aracı (0.30.5): tree-sitter ile dosya, fonksiyon ve çağrı grafiğinden oluşan harita kurar (model ve anahtar gerektirmez, kod değişince kendini tazeler); `.trail/learnings/` altındaki koda bağlı karar kayıtlarını (`touches`) görev başında ajana getirir ve `trail check` ile commit'i bu kararlara karşı denetler. MCP yerine CLI + yerel araç köprüsü (`trail`) + proje `AGENTS.md` bölümü olarak kullanılır (MIT).
- https://github.com/mksglu/context-mode - Araç çıktısını sandbox'ta filtreleyip bağlamı hafifleten bağlam sıkıştırma MCP sunucusu (üretici iddiası: %98'e varan azaltma). Yalnız büyük dış çıktı/log için kullanılır; desteklenen platformda (ZCode pilotu) resmî hook'lar büyük Read/Bash/WebFetch çıktısını otomatik sandbox'a yönlendirir, desteklenmeyende MCP-only çalışır.
- https://github.com/oraios/serena - Dil sunucuları (LSP) üzerinden anlamsal arama, sembol düzeyinde okuma, düzenleme ve refactor yapan MCP araç seti (sabit 2.1.0); 40+ dil (PHP, Python, Rust, TypeScript, JavaScript, CSS/SCSS, Vue, Svelte dahil) destekler (GPL-3.0-or-later çekirdek, SolidLSP MIT).
- https://github.com/redhat-et/ripwire - Kodlama ajanları için sıfır bağımlılıklı C++23 CLI (0.7.0): depoyu okumadan `--for` ile doğru dosyaları bulur, blast radius ve çalıştırılacak testleri çıkarır, `--edit-check`/`--quality-delta`/`--test-gate` ile kalite kapısı kurar; CLI + beceri + yerel araç köprüsü (`ripwire`) olarak kurulur, hook ve ayrı MCP sunucusu kurulmaz (Apache-2.0).
- https://github.com/ChromeDevTools/chrome-devtools-mcp - Ajanların Chrome'u MCP üzerinden kontrol etmesini, DOM ve ağ trafiğini denetlemesini sağlayan resmî Chrome DevTools aracı (1.15.0) ve tarayıcı katmanının ana yapısı. Ajanlar yalnız kullanıcının ayırdığı Chrome'u ve o Chrome'un kendi profilini kullanır; kullanıcının kişisel Chrome'u hiç başlatılmaz, bağlanılmaz, kapatılmaz. Denetçi (`araclar/tarayici/tarayici.mjs`) ayrılan Chrome'u uzaktan hata ayıklama portuyla başlatır ya da çalışan örneği benimser; `sarmala.mjs` gecikmeli köprüden `--browserUrl` ile bağlanır. Eşzamanlı ajanlar varsayılan olarak aynı örneği paylaşır.
- https://github.com/DietrichGebert/ponytail - Ajanı "odadaki en tembel kıdemli geliştirici" gibi düşündürerek üçüncü parti paket ve aşırı mühendislik yerine en küçük çözümü seçtiren YAGNI becerisi.
- https://github.com/tt-a1i/simplify-codebase - Kod tabanındaki gereksiz soyutlama ve karmaşıklığı davranışı bozmadan kanıtlayıp temizleyen analiz becerisi.
- https://github.com/BehiSecc/VibeSec-Skill - Web uygulamalarında güvenli kod yazımı için "bug hunter" bakışı kazandıran beceri: erişim kontrolü ve IDOR, XSS, CSRF, istemci tarafı secret sızıntısı, açık yönlendirme, SSRF, güvensiz dosya yükleme, SQL enjeksiyonu, XXE, yol geçişi ve JWT güvenliği; Apache-2.0 lisanslı tek `SKILL.md` (`vibesec`).
- https://github.com/alibaba/open-code-review - Deterministik kurallar ile LLM ajanını birleştirerek satır bazlı hata ve güvenlik açığı (NPE, thread-safety, XSS, SQL injection) tespit eden inceleme aracı.
- https://github.com/obra/superpowers - Ajanı beyin fırtınası, şartname, planlama, TDD, sistematik hata ayıklama, alt ajanla paralel yürütme ve tamamlama doğrulaması adımlarından geçiren metodoloji çerçevesi (MIT, 15 beceri). Resmî eklenti yolları yanında kanonik `~/.agents/skills` köküne 15 beceri kopyalanır; `using-superpowers` sohbet başında yüklenir.

## Tasarım ve arayüz

- https://github.com/pbakaus/impeccable - Ajanın ürettiği jenerik "AI slop" tasarımı deterministik dedektör kurallarıyla yakalayan, tarayıcıda canlı yineleme yaptıran tasarım kılavuzu ve becerisi.
- https://github.com/emilkowalski/skills - Vercel ve Linear deneyimine dayanan tasarım ve animasyon becerileri; easing, gölge ve native his kararlarını iyileştirir.
- https://github.com/GoogleChrome/modern-web-guidance - Google Chrome, Microsoft Edge, Mozilla Firefox ve MDN ekiplerinin birlikte yürüttüğü, güncel web platformu uzmanlığını ve Baseline uyumluluk verisini kodlama ajanına taşıyan beceri takımı: `modern-web-guidance` (209 Markdown kılavuz + yerel CLI `search`/`retrieve`/`legacy-scan`) ve `chrome-extensions` (Manifest V3) becerileri (Apache-2.0).


## Opsiyonel paketler

Bu yedi paket çekirdek kapsamda değildir. Kurulum planında tek soruyla önerilir: onaylanan paket çekirdek satırlarla aynı kuralla **global ve sürekli etkin** kurulur, onaylanmayan **hiç kurulmaz**. Seçim yoksa varsayılan kurulmamaktır. Kurulum yeri global ortamdır; `02`–`08` proje dizinlerindeki gibi projeye kurulmaz.

- https://github.com/obsidianmd/obsidian-skills - Obsidian'ın resmî ajan becerileri: Obsidian Flavored Markdown, Bases, JSON Canvas, CLI, Headless, Defuddle ve Knap için yedi beceri (MIT, 1.2.3).
- https://github.com/iOfficeAI/OfficeCLI - Word, Excel ve PowerPoint belgelerini tek ikiliyle okuyup düzenleyen, HTML/PNG render ile görsel denetim döngüsünü kapatan Apache-2.0 CLI/MCP (1.0.163).
- https://github.com/docling-project/docling-mcp - PDF, taranmış belge ve karmaşık tabloları yerel OCR ile yapılandırılmış Markdown'a çeviren MCP sunucusu (3.5.1, MIT); büyük belgelerde anchor-first okuma (özet → arama → tek öğe) tercih edilir.
- https://github.com/yucezerey/turkish-anti-ai-skill - Türkçe metindeki yapay zekâ izlerini (translationese, TDK hataları, cümle mimarisi) temizleyen Agent Skill ve humanizer; 3 çalışma modu, 4 referans dosyası ve deterministik Python dedektörü (`scripts/detect_tr_ai.py`), MIT.
- https://github.com/meodai/skill.color-expert - Renk bilimi için ajan becerisi: renk uzayları, APCA/WCAG erişilebilirliği, palet üretimi, pigment karışımı ve tarihsel renk kuramını kapsayan 180'den fazla referans dosyası.
- https://github.com/spgroupenerji/skills - SP GROUP ajan yeteneklerinin deposu; mimari, tasarım, görsel tedarik, fatura/teklif ve medya becerilerini içerir.
- https://github.com/garrytan/gskills - Ajan becerileri koleksiyonu ve yerel beceri yönlendiricisi (MIT): 170 test edilmiş SKILL.md iş akışı (PDF, diyagram, QR, tablo, sunum, güvenlik ve arayüz denetimi, hukuk, veri, GTM/SEO, medya, briefing); 125'i veritabanı gerektirmez, 45'i GBrain ister. GBrain'siz varsayılan kurulum 108 bağımsız beceri kurar; 17 opt-in-only beceri (`hardware`, `drafting-reference`) yalnız açıkça istenirse eklenir. Resmî `install.mjs` Bun ve desteklenen harness ister (Claude Code, Codex, Hermes, Gemini CLI, Pi, Grok, Muse, OpenClaw, QM) ve kanca ile zamanlanmış senkron yazar; filo platformlarında upstream "Any other agent" yolu uygulanır: tam klon korunur, bağımsız beceri klasörleri `~/.agents/skills/` altına dizin bağlantısıyla bağlanır (kopyalama yok; 33 becerideki 43 betik `../../../lib/` içe aktarır), aynı adlı mevcut beceri atlanır.

## İşletim sistemine özgü araçlar

Bu bölümdeki `çekirdek-windows` satırları yalnız Windows 10/11 x64/ARM64'te zorunlu ve sürekli etkindir; diğer işletim sistemlerinde satır `atlandı (işletim sistemi)` olarak raporlanır ve hiçbir yapılandırmaya yazılmaz. Bugün katalogda yalnız Windows satırı vardır.

- https://github.com/QwinkleTee/fastsh - Windows 10/11 için tek dosyalık Rust ikilisi (MIT): komutları kalıcı süreçte çalıştırıp kabuk başlatma ve boru (pipe) bekleme gecikmesini kaldırır; 59 yerleşik komut, `run_batch` ile paralel toplu yürütme, web çıktısını yapısal haritaya indirgeyen `fetch` ve `run`, `run_batch`, `session` araçlı MCP sunucusu. MCP-only kurulur (indirilen ikiliden `install --only <platform>`); upstream `--with-rules` seçeneği ikinci kural katmanı ve PreToolUse kancası yazdığı için kullanılmaz. Yalnız Windows 10/11 x64/ARM64.

## Yerel altyapı

- [Yerel araç köprüsü](arac-rolleri.md) - ripwire ve Trail-Code'u tek MCP yüzeyinde toplayan sıfır bağımlılıklı yerel köprü: 3 kaba araç (`yerel_durum`, `ripwire`, `trail`), code-mode modülü (`araclar.mjs`) ve ZCode talimat kancası (`--talimat`).

Araç rolleri, olay ve depo sahipliği: [arac-rolleri.md](arac-rolleri.md). Hafıza katmanları ve saklama: [hafiza-politikasi.md](hafiza-politikasi.md).
