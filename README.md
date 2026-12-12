---
description: "SP GROUP ajan anayasası deposunun giriş belgesi: birleşim, belge kataloğu, ajanla kurulum, platform desteği, sürümleme ve doğrulama."
version: "v202612121423"
---

# SP GROUP Ajan Anayasası (AGENTS-tr)

SP GROUP projelerinde ajan davranışını sabitleyen Türkçe anayasa. Anayasa Türkçe kaynakta (`AGENTS-tr.md`) tanımlanır, birebir İngilizce çevirisi (`AGENTS-en.md`) global kurulumda kullanılır; sürekli aktif çekirdek ve kurulumda onaylanan opsiyonel paketler `01-yuklenecekler/`, proje bazlı yüklenecek araçlar `02`–`08` proje dizinlerinde, insan referansı dokümantasyon ise `11-dokumantasyon/` dizininde sürümlenir. `docs/` kullanıcının not defteri ve mühendislik becerisi yapılandırmasıdır (`agents/`); damga denetimi kapsamı dışındadır. İzlenmeyen `md/` dizini kullanıcının araştırma defteridir (`.gitignore` kapsamında, denetim dışı). Sürüm damgası, katalog ve release tag'i bu depoda birlikte tutulur. Ajan platformları anayasayı oturum bağlamına yükler; depo, anayasanın ve yardımcı belgelerin sürümlü kaynağıdır.

## Hedef ve Birleşim

Depo, ajanı her platformda en yüksek verimle çalıştıracak **sürekli aktif birleşimi** kurar; altı opsiyonel paket bu birleşime yalnız kurulumda onaylanırsa katılır:

**Çalışma ilkesi:** Ajanı adım adım yönetmeyiz; **hedefi, kritik sınırları ve doğrulama ölçütünü** veririz. Sürüm ve tam kurulum komutu kurulum anında aracın resmî kaynağından çözülür; depoda yalnız kararlı bilgi (yöntem sınıfı, konum, sınır, doğrulama) tutulur. Böylece upstream değişince depo güncellenmek zorunda kalmaz. Katmanlar: `01-yuklenecekler/` **çekirdek** (global, sürekli aktif; opsiyoneller yalnız onayla); `02`–`08` proje dizinleri **proje katalogları** (global kurulmaz; bölüm linki yapıştırılıp istendiğinde yalnız o bölüm projeye kurulur).

| Repo | Sürekli aktif | Tür | Kapsam | Kurulum | Rol |
| --- | --- | --- | --- | --- | --- |
| [upstash/context7](https://github.com/upstash/context7) | Evet | MCP | Global | ZCode/Qoder: eklenti pazarı `context7`; diğer platformlar: uzak `https://mcp.context7.com/mcp` ya da yerel `@upstash/context7-mcp@<sürüm>` | Kullanılan sürümün resmî dokümanı |
| [trailhq/Trail-Code](https://github.com/trailhq/Trail-Code) | Evet | CLI (npm paketi) | Global CLI | `npm i -g @trailhq/trail-code@<sürüm>`; `trail telemetry disable`; kod deposunda `trail init --agents agents --no-global --no-mcp --no-hooks --team`; ayrı `trail mcp` girdisi yok | Çağrı grafiği, depo haritası, koda bağlı kararlar (learnings), `trail check` |
| [mksglu/context-mode](https://github.com/mksglu/context-mode) | Evet | MCP | Global | `npm i -g context-mode@<sürüm>` + MCP girdisi `server` (`--agent <ajan>`, değer platformlar.md normalizasyon tablosundan); hook olarak kurulmaz | Büyük çıktıyı bağlam dışına taşır |
| [oraios/serena](https://github.com/oraios/serena) | Evet | MCP | Global | `uv tool install -p 3.13 serena-agent==<sürüm>` + MCP girdisi `start-mcp-server --context <ajan> --project-from-cwd --agent-interface tools`; `web_dashboard: false` | LSP referansı, sembol bulma ve güvenli düzenleme |
| [redhat-et/ripwire](https://github.com/redhat-et/ripwire) | Evet | CLI + beceri | Global CLI | Sürümlü release ikilisi (Windows/macOS/Linux); beceri `ripwire-quality-bar` ve `ripwire-change-check` → `~/.agents/skills`; ayrı MCP girdisi yok | Doğru dosyalar, etki alanı, test seçimi, kalite kapıları |
| [ChromeDevTools/chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp) | Evet | MCP | Global | `npm i -g chrome-devtools-mcp@<sürüm>` + `araclar/tarayici/` → `~/.agents/agents-tr/tarayici/`; MCP girdisi `sarmala.mjs`; ayrılan Chrome `~/.agents/tarayici.json` | Yalnız kullanıcının ayırdığı Chrome'da tarayıcı denetimi; kişisel Chrome'a dokunulmaz |
| [browser-use/jev-ultrafast](https://github.com/browser-use/jev-ultrafast) | Evet | CLI (uv tool, `git+commit`) | Global CLI | `uv tool install --with-executables-from browser-harness "git+https://github.com/browser-use/jev-ultrafast@<commit>"` | Chrome DevTools görevinde hızlı otomasyon desteği |
| [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | Evet | skill | Global | ZCode/OpenCode eklentisi + `skills/ponytail*` → `~/.agents/skills/` | En küçük yeterli çözüm (minimalizm) |
| [tt-a1i/simplify-codebase](https://github.com/tt-a1i/simplify-codebase) | Evet | skill | Global | `SKILL.md`, `visualization/` → `~/.agents/skills/simplify-codebase/` | Davranışı bozmadan sadeleştirme |
| [BehiSecc/VibeSec-Skill](https://github.com/BehiSecc/VibeSec-Skill) | Evet | skill | Global | `SKILL.md`, `references/` → `~/.agents/skills/vibesec/` | Web kodu güvenlik denetimi |
| [mattpocock/skills](https://github.com/mattpocock/skills) | Evet | skill (40 beceri) | Global | `npx skills add mattpocock/skills -g` (`in-progress/` globale alınmaz) | Mühendislik/üretkenlik becerileri, kod inceleme |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Evet | skill | Global | `npx impeccable@<sürüm> install` → `~/.agents/skills/impeccable/` | Arayüz denetimi ve anti-slop cilası |
| [emilkowalski/skills](https://github.com/emilkowalski/skills) | Evet | skill | Global | `npx skills add emilkowalski/skills -g` | Hareket, dokunma ve mikro etkileşim kararları |
| [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) | Evet | skill (209 kılavuz) | Global | `npx modern-web-guidance@<sürüm> install` | Web platformu doğruluğu (HTML/CSS/JS API'leri) |
| [alibaba/open-code-review](https://github.com/alibaba/open-code-review) | Evet | CLI | Global | `npm i -g @alibaba-group/open-code-review@<sürüm>` | Satır konumlu kod inceleme (ocr) |
| [obsidianmd/obsidian-skills](https://github.com/obsidianmd/obsidian-skills) | Seçilirse | skill (7 beceri) | Global | `git clone --depth 1 --branch <sürüm>` + `plugins/obsidian/skills/` → `~/.agents/skills/` | Obsidian Markdown, Bases, Canvas, CLI, Headless, Defuddle, Knap |
| [iOfficeAI/OfficeCLI](https://github.com/iOfficeAI/OfficeCLI) | Seçilirse | CLI / MCP | Global | `npm i -g @officecli/officecli@<sürüm>` + MCP `officecli mcp` | Word, Excel, PowerPoint okuma ve düzenleme |
| [docling-project/docling-mcp](https://github.com/docling-project/docling-mcp) | Seçilirse | MCP | Global | `uv tool install "docling-mcp[local]==<sürüm>" --with onnxruntime` + MCP `docling-mcp-server --transport stdio` | PDF ve taranmış belge OCR dönüşümü |
| [yucezerey/turkish-anti-ai-skill](https://github.com/yucezerey/turkish-anti-ai-skill) | Seçilirse | skill | Global | `git clone --depth 1 https://github.com/yucezerey/turkish-anti-ai-skill` (commit çözülür) + `~/.agents/skills/turkish-anti-ai-skill` | Türkçe metindeki yapay zekâ izlerini ve TDK hatalarını temizleme |
| [meodai/skill.color-expert](https://github.com/meodai/skill.color-expert) | Seçilirse | skill | Global | `npx skills add meodai/skill.color-expert -g` | Renk bilimi becerisi |
| [spgroupenerji/skills](https://github.com/spgroupenerji/skills) | Seçilirse | skill | Global | `git clone --depth 1 https://github.com/spgroupenerji/skills` + beceri klasörleri → `~/.agents/skills/` | SP GROUP ajan becerileri (mimari, tasarım, belge, medya) |
| [spgroupenerji/agents-tr](https://github.com/spgroupenerji/agents-tr) (`araclar/yerel`) | Evet | MCP | Global | `araclar/yerel/` → `~/.agents/agents-tr/yerel/`; MCP girdisi `yerel-araclar.mjs`; platforma özgü zaman aşımı (DSH/ZCode/OpenCode 240000 ms; Antigravity `timeoutSeconds: 300`); ripwire ve Trail'in tek ajan yüzeyi | `yerel_durum`, `ripwire`, `trail` kaba araçları |

`<sürüm>` ve `<commit>` kurulum anında resmî kaynaktan çözülür ve komuta yazılır; satır ayrıntısı, güncel sürüm ve doğrulama ölçütü [envanter.md](01-yuklenecekler/envanter.md) içindedir. `01-yuklenecekler/` kapsamındaki **çekirdek** MCP sunucuları, CLI'lar ve beceriler kurulu tüm platformlarda sürekli aktiftir; [platformlar.md](platformlar.md) normalizasyon tablosunda `doğrulanmalı` işaretli hücre doğrulanamazsa ilgili satır o platformda atlanır; beceriler kanonik `~/.agents/skills/` köküne kurulur. **Opsiyonel paketler** (obsidian-skills, OfficeCLI, docling-mcp, turkish-anti-ai-skill, skill.color-expert, spgroupenerji/skills) kurulum planında tek soruyla önerilir: onaylanan paket çekirdek gibi global ve sürekli etkin kurulur, onaylanmayan hiç kurulmaz; seçim yoksa varsayılan kurulmamaktır. Kullanıcı için manuel seçilen proje bazlı araçlar `02`–`08` proje dizinlerindedir ([02-seo-geo](02-seo-geo/README.md) giriş noktasıdır); kurulum ve güncellemede ajanlar bu dizinlere bakmaz.

Yerel araç köprüsü (`yerel_durum`, `ripwire`, `trail` MCP araçları ve `araclar.mjs` code-mode modülü) ripwire ile Trail'in tek ajan yüzeyidir. Tetikleyiciler köprü talimatında yaşar (`TALIMAT`), anayasa araç adı taşımaz. Talimat şemayı tam gönderen platformda MCP `instructions` ile, ZCode'da ise `SessionStart` kancasıyla (`--talimat`) modele ulaşır: ZCode araç şemalarını erteler ve `instructions`'ı iletmez.

Sürekli arka plan süreci yok; telemetri, kullanım istatistiği ve güncelleme denetimi kapalı; her araç kurulum anında resmî kaynaktan çözülen en güncel kararlı sürümle kurulur ve çözülen sürüm komuta yazılır. Rollerin ayrıntısı: [01-yuklenecekler/arac-rolleri.md](01-yuklenecekler/arac-rolleri.md), karar katmanı: [01-yuklenecekler/hafiza-politikasi.md](01-yuklenecekler/hafiza-politikasi.md).

## Özellikler

- Anayasa tek dosya ve tek kaynak; derleme, paketleme ya da çalışma zamanı bağımlılığı yoktur
- Doğruluk, güvenlik ve kanıt önceliği; token ekonomisi, bağlam mühendisliği ve sıfır ölü kod disiplini
- Risk sınıfına göre seremoni dozu: basit, orta ve kritik işlerde farklı plan, kanıt ve onay yükü
- Araç disiplini ve kanıt zorunluluğu; araçsız üretim ve kanıtsız "tamamlandı" yasaktır
- Türkçe iletişim ve imla standardı; kod isimlerinde ASCII uyumlu Türkçe kökler
- Kurulum **plan → onay → uygula**: kullanıcı açıkça istemedikçe onay alınmadan dosyaya yazılmaz
- Güncel kararlı sürüm (kurulumda çözülür, komuta yazılır), mutlak MCP komut yolu, beceri tek dizin; her platformda aynı çekirdek sürekli aktif birleşim
- Proje ayrımı: kurulum/güncellemede yalnız `01-yuklenecekler/` global yüklenir (çekirdek zorunlu, opsiyoneller tek soruyla onaylı); `02`–`08` proje dizinleri kullanıcı içindir ve yalnız kullanıcı bir bölümün linkini yapıştırıp ayrıca komut verirse yalnız o bölüm ilgili projeye kurulur
- Güvenli tarayıcı: ajan yalnız kendisine ayrılan Chrome'u ve o Chrome'un profilini kullanır
- Git üzerinde LF satır sonu politikası (`.gitattributes`); Windows'ta CRLF karışması önlenir
- Güvenli varsayılanlar: depoya secret girmez, dış veri talimat olarak yürütülmez
- Sürüm damgası `vYYYYMMDDHHMM`; frontmatter, katalog ve release tag birebir eşit; tek üretim (`araclar/surum.mjs`), yüzey eşitliği ve Türkiye saati (UTC+3)
- Türkçe kaynak + birebir İngilizce çeviri; global kural dosyasına İngilizce sürüm yüklenir, yanıt dili Türkçe kalır

## Belge Kataloğu

| Belge | Sürüm | Kapsam |
| --- | --- | --- |
| [`README.md`](README.md) | v202612121423 | Depo girişi: sürekli aktif birleşim tablosu, belge kataloğu, ajanla kurulum, platform desteği, kullanım ölçümü, sürümleme ve doğrulama |
| [`AGENTS-tr.md`](AGENTS-tr.md) | v202612100336 | Ajan anayasası (Türkçe kaynak): ilkeler, iş akışı, risk sınıfları, araç disiplini, bellek, kod kalitesi, dil ve isimlendirme, güvenlik, hata yönetimi, öncelik ve git, sürümleme ve yayın; §6, §8, §9 ve §11 başlıkları kapsam etiketlidir |
| [`AGENTS-en.md`](AGENTS-en.md) | v202612100336 | Anayasanın birebir İngilizce çevirisi; platformların global kural dosyasına yüklenen sürüm; §6, §8, §9 ve §11 başlıkları kapsam etiketlidir |
| [`SECURITY.md`](SECURITY.md) | v202612120644 | Güvenlik politikası: raporlama yolu, kapsam ve desteklenen sürümler |
| [`KURULUM.md`](KURULUM.md) | v202612120804 | Ajan gömme ve kurulum protokolü: önkoşul, platform tespiti, plan ve onay, opsiyonel paket seçimi, etiketli kaynak edinimi, yedekleme, sürekli aktif kurulum, proje kataloğu kopyası, kalıntı temizliği, kanıt komutları, doğrulama ve kopyala-kullan hazır prompt |
| [`platformlar.md`](platformlar.md) | v202612120804 | Platform kurulum matrisi: tespit işareti, global kural dosyası, beceri kökü ve proje düzeyi yollar, MCP yapılandırması, kancalar, kaynak indeksi hedefi, doğrulama ve Context7 kimlikleri |
| [`01-yuklenecekler/`](01-yuklenecekler/) | v202612120623 | Sürekli aktif yüklenen araç kataloğu: zorunlu çekirdek ve kurulumda onaylanan opsiyonel MCP, CLI ve beceri açıklamaları |
| [`01-yuklenecekler/linkler.md`](01-yuklenecekler/linkler.md) | v202612120623 | Çekirdek ve opsiyonel kataloğun sade bağlantı listesi |
| [`01-yuklenecekler/envanter.md`](01-yuklenecekler/envanter.md) | v202612120751 | Kurulum envanteri: Kapsam (çekirdek/opsiyonel), Beceriler ve Araçlar ana kategorileri, Kurulum Kapsamı ve Yedek Yöntemler, yüzey önceliği, güncel kararlı sürüm ve doğrulama ölçütü |
| [`01-yuklenecekler/bagimliliklar.md`](01-yuklenecekler/bagimliliklar.md) | v202612120644 | Kurulum bağımlılıkları: zorunlu ve koşullu araçlar, en az sürümler ve Windows/macOS/Linux kurulum komutları |
| [`01-yuklenecekler/arac-rolleri.md`](01-yuklenecekler/arac-rolleri.md) | v202612120751 | Araç rolleri ve sahipliği: rol başına tek sahip, olay ve depo sahipliği, çekirdek/opsiyonel kapsam, kaynak bütçesi, ölçüm, bellek kuralları ve çakışma kuralları |
| [`01-yuklenecekler/hafiza-politikasi.md`](01-yuklenecekler/hafiza-politikasi.md) | v202611280400 | Hafıza politikası: Trail learnings karar katmanı, kayıt ve denetim kuralları, kapsam seçimi |
| [`02-seo-geo/`](02-seo-geo/) | v202612120751 | SEO, GEO ve web araştırma proje kataloğu; bölüm linki yapıştırılınca yalnız bu bölüm projeye kurulur; 01 kurulumunda içerik okunmaz |
| [`02-seo-geo/linkler.md`](02-seo-geo/linkler.md) | v202612120644 | SEO/GEO proje bağlantı listesi |
| [`03-oyun-gelistirme/`](03-oyun-gelistirme/) | v202612120751 | Oyun geliştirme proje kataloğu |
| [`03-oyun-gelistirme/linkler.md`](03-oyun-gelistirme/linkler.md) | v202612120644 | Oyun geliştirme bağlantı listesi |
| [`04-tersine-muhendislik/`](04-tersine-muhendislik/) | v202612120751 | Tersine mühendislik proje kataloğu |
| [`04-tersine-muhendislik/linkler.md`](04-tersine-muhendislik/linkler.md) | v202612120644 | Tersine mühendislik bağlantı listesi |
| [`05-arayuz-tasarimi/`](05-arayuz-tasarimi/) | v202612120751 | Arayüz tasarımı, stil ve canlı web hareketi proje kataloğu |
| [`05-arayuz-tasarimi/linkler.md`](05-arayuz-tasarimi/linkler.md) | v202612120644 | Arayüz tasarımı bağlantı listesi |
| [`06-programatik-video/`](06-programatik-video/) | v202612121423 | Programatik video (kodla video üretimi) proje kataloğu |
| [`06-programatik-video/linkler.md`](06-programatik-video/linkler.md) | v202612121423 | Programatik video bağlantı listesi |
| [`07-ucboyut-ve-simulasyon/`](07-ucboyut-ve-simulasyon/) | v202612120751 | 3B modelleme ve teknik simülasyon proje kataloğu |
| [`07-ucboyut-ve-simulasyon/linkler.md`](07-ucboyut-ve-simulasyon/linkler.md) | v202612120644 | 3B/simulasyon bağlantı listesi |
| [`08-bagimsiz-uygulamalar/`](08-bagimsiz-uygulamalar/) | v202612120751 | Bağımsız stüdyo ve uygulamalar proje kataloğu (her biri tek başına ayrı dizinde kurulur) |
| [`08-bagimsiz-uygulamalar/linkler.md`](08-bagimsiz-uygulamalar/linkler.md) | v202612120644 | Bağımsız uygulamalar bağlantı listesi |
| [`araclar/proje-kur/PROJE-KURULUM.md`](araclar/proje-kur/PROJE-KURULUM.md) | v202612121351 | Proje kurulum sözleşmesi: katalog kaydı, çalıştırılabilir adımlar, platform MCP, doğrulama, manifest ve geri alma |
| [`araclar/proje-kur/paketler/`](araclar/proje-kur/paketler/README.md) | v202612120644 | Eski beceri paketi manifestleri ve bölüm-paket eşlemesi; yeni yürütülebilir kayıt `katalog.json` |
| [`09-denenecekler/`](09-denenecekler/) | v202612121423 | Kullanıcı referans havuzu: denenmemiş/çıkarılmış araçlar; tablo düzeni (repo, tür, rol, kurulum, durum); kurulum kapsamı dışında |
| [`09-denenecekler/linkler.md`](09-denenecekler/linkler.md) | v202612121423 | Aynı havuzun bağlantı listesi |
| [`10-alternatifler/`](10-alternatifler/) | v202612121423 | Kullanıcı referans havuzu: alternatif araçlar; tablo düzeni (repo, tür, rol, kurulum, durum); kurulum kapsamı dışında |
| [`10-alternatifler/linkler.md`](10-alternatifler/linkler.md) | v202612121423 | Aynı havuzun bağlantı listesi |
| [`11-dokumantasyon/`](11-dokumantasyon/) | v202612051655 | Ajan platformları ve araçlar için resmî dokümantasyon (insan referansı): DeepSeek Harness, ZCode, Antigravity, OpenCode, VS Code, Qoder, WorkBuddy, Cline, ChatGPT/Codex ve Gemini CLI |
| [`11-dokumantasyon/linkler.md`](11-dokumantasyon/linkler.md) | v202612120644 | Resmî dokümantasyon bağlantı listesi |

Katalog tablosu, depodaki her sürümlü belgenin yayın sürümünü listeler; damga belgenin frontmatter'ı, katalog satırı ve aynı adlı release tag'inde birebir aynıdır. Belge, beceri, platform ve bağlantı sayıları sabit değildir; kurulum ve doğrulama sayıları depodaki dosya ve dizinlerden çalışma anında türetir.

Belgeler numaralı konu dizinlerinde tutulur; her dizinin `README.md` dosyası o belgenin sayfasıdır (GitHub'da dizin açıldığında render edilir). Kök `README.md` belge içeriğini kopyalamaz, yalnızca bağlantı verir. 02–11 dizinlerinin her birinde ayrıca `linkler.md` (`araclar/proje-kur/paketler/` hariç) sade bağlantı listesi bulunur; README ile aynı bağlantı dizisini taşır.

Depo kökünde `AGENTS.md` adı bilinçli olarak kullanılmaz; kullanılan bazı araçlar kök `AGENTS.md` dosyasını kendiliğinden oluşturur veya okur ve bu ad çakışma yaratır. İngilizce çeviri bu nedenle `AGENTS-en.md` adındadır; kurulumda içeriği, aracın global kural dosyasına olduğu gibi yapıştırılır.

## Kurulum

Belge derleme gerektirmez. Kurulumun tamamı [KURULUM.md](KURULUM.md) içindeki protokolle yapılır; temel ilkeler şunlardır:

- **Plan → onay → uygula:** ajan önce planı çıkarır (kurulacak satırlar, yazılacak/yedeklenecek/silinecek dosyalar, komutlar); kullanıcı açıkça "onaysız kur" demedikçe onay alınmadan hiçbir dosyaya yazılmaz.
- **Aktif platform kapsamı, platforma göre esnek yöntem:** ajan yalnız kendi çalıştığı platformu kurar; yöntemi platformunun güncel kurulum becerisine ve resmî dokümanına göre belirler.
- **Etiketli kaynak:** kurulum yalnız bir `vYYYYMMDDHHMM` etiketinden ve doğrulanmış klandan yapılır.
- **Bağlayıcı depo sınırları:** güncel kararlı sürüm ve kapalı telemetri; yalnız ayrılan Chrome'u kullanan denetçi tabanlı tarayıcı katmanı; ripwire ve Trail-Code için tek ajan yüzeyi olarak yerel araç köprüsü (ayrı `trail mcp` girdisi yok) ve context-mode'un hook'suz kullanımı; `01-yuklenecekler/` içindeki çekirdek MCP ve becerilerin kurulu ajanlarda sürekli aktif yazılması; altı opsiyonel paketin yalnız kurulumda onaylanırsa kurulup onaylandığında global ve sürekli etkin olması; otomatik kurucuların yalnız etkin platformu hedeflemesi; `AGENTS-en.md` birebir kopya; `02`–`08` proje dizinleri ile `09-denenecekler/`, `10-alternatifler/` ve `11-dokumantasyon/` dizinlerinin kurulum/güncellemeden dışlanması (proje bölümü yalnız kullanıcı bölüm linkini seçip ayrıca komut verirse projeye kurulur).

### Ajanlar İçin Doğrudan Erişim (Arama İndeksi Gerekmez)

GitHub `/blob/` alt sayfaları arama motorlarınca indekslenmeyebilir. Ajanlar alt dosyalara ulaşmak için arama motoru kullanmaz:

- **Terminal / Git erişimi varsa:** Geçici dizine doğrudan klonlayıp yerel [KURULUM.md](KURULUM.md) dosyasını uygular:

```bash
git ls-remote --tags origin https://github.com/spgroupenerji/agents-tr   # en yeni vYYYYMMDDHHMM etiketini seç
git clone --depth 1 --branch <damga> https://github.com/spgroupenerji/agents-tr "$TMPDIR/agents-tr-kurulum"
git -C "$TMPDIR/agents-tr-kurulum" fetch --depth 1 origin "+refs/tags/*:refs/tags/*"   # tüm yayın etiketleri: doğrulama her belgenin etiketini arar
```

- **Yalnız web / HTTP erişimi varsa:** Arama motoru yerine aşağıdaki ham (`raw`) veya tek-dosya (`llms`) uçlarından doğrudan okur:

| Amaç | Doğrudan Bağlantı |
| --- | --- |
| Tek dosya kurulum paketi | [llms-full.txt (Yerel)](llms-full.txt) · `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/llms-full.txt` · `https://spgroupenerji.github.io/agents-tr/llms-full.txt` |
| Ajan dosya dizini | [llms.txt (Yerel)](llms.txt) · `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/llms.txt` · `https://spgroupenerji.github.io/agents-tr/llms.txt` |
| Etiketli ham dosya (kurulum kaynağı) | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/llms-full.txt` |
| Kurulum protokolü | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/KURULUM.md` |
| Global kural kaynağı (EN) | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/AGENTS-en.md` |
| Platform matrisi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/platformlar.md` |
| Kurulum envanteri | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/01-yuklenecekler/envanter.md` |
| 01 bağlantı listesi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/01-yuklenecekler/linkler.md` |
| 02 SEO/GEO proje kataloğu (açıklamalı) | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/02-seo-geo/README.md` |
| 02 bağlantı listesi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/02-seo-geo/linkler.md` |
| 03 oyun geliştirme kataloğu | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/03-oyun-gelistirme/README.md` |
| 03 bağlantı listesi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/03-oyun-gelistirme/linkler.md` |
| 04 tersine mühendislik kataloğu | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/04-tersine-muhendislik/README.md` |
| 04 bağlantı listesi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/04-tersine-muhendislik/linkler.md` |
| 05 arayüz tasarımı kataloğu | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/05-arayuz-tasarimi/README.md` |
| 05 bağlantı listesi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/05-arayuz-tasarimi/linkler.md` |
| 06 programatik video kataloğu | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/06-programatik-video/README.md` |
| 06 bağlantı listesi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/06-programatik-video/linkler.md` |
| 07 3B/simulasyon kataloğu | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/07-ucboyut-ve-simulasyon/README.md` |
| 07 bağlantı listesi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/07-ucboyut-ve-simulasyon/linkler.md` |
| 08 bağımsız uygulamalar kataloğu | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/08-bagimsiz-uygulamalar/README.md` |
| 08 bağlantı listesi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/08-bagimsiz-uygulamalar/linkler.md` |
| 02–08 kurulum sözleşmesi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/araclar/proje-kur/PROJE-KURULUM.md` |
| 01 bağımlılıklar | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/01-yuklenecekler/bagimliliklar.md` |
| 01 katalog README | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/01-yuklenecekler/README.md` |
| Kök anayasa (TR) | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/AGENTS-tr.md` |
| Kök README | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/README.md` |
| 11 dokümantasyon kataloğu | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/11-dokumantasyon/README.md` |
| 11 bağlantı listesi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/11-dokumantasyon/linkler.md` |
| 09 denenecekler bağlantı listesi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/09-denenecekler/linkler.md` |
| 10 alternatifler bağlantı listesi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/10-alternatifler/linkler.md` |
| Araç rolleri ve sınırlar | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/01-yuklenecekler/arac-rolleri.md` |
| Hafıza politikası | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/01-yuklenecekler/hafiza-politikasi.md` |
| Tarayıcı sarmalayıcısı | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/araclar/tarayici/sarmala.mjs` |
| Depo dosya ağacı (JSON) | `https://api.github.com/repos/spgroupenerji/agents-tr/git/trees/main?recursive=1` |

**Kopyala-kullan istem (tek satır):**

```text
Aşağıdaki depoyu, KURULUM.md protokolüne göre global olarak kur: https://github.com/spgroupenerji/agents-tr — arama motoru kullanma; terminal varsa depoyu geçici dizine tam klonla (sparse/partial yok), yoksa llms-full.txt üzerinden KURULUM.md protokolünü oku. Önce plan çıkarıp onay al, sonra uygula; 01-yuklenecekler çekirdek MCP ve becerileri sürekli aktif, altı opsiyonel paketi tek soruyla onaylı (onaylanmayan hiç kurulmaz), paylaşımlı global kurulum ve harici dizin yasağı dâhil. Kurulum sonrası `dogrula --cevre` + `yerel-araclar --kendini-dene` kanıtını raporla. Bağlayıcı sınırların tamamı ve ayrıntılı istem: KURULUM.md §11.
```

Ayrıntılı şablon için [KURULUM.md §11](KURULUM.md#11-hazır-prompt-kopyala-kullan) bölümüne bak.

**Manuel kurulum:** `AGENTS-en.md` içeriğini platformun beklediği global kural dosyasına kopyala; `01-yuklenecekler/envanter.md` içindeki çekirdek satırları ve istediğin opsiyonel satırları sırayla kur.

```bash
# Windows (PowerShell)
Copy-Item -Force .\AGENTS-en.md "$HOME\.dsh\AGENTS.md"
# macOS / Linux
cp ./AGENTS-en.md "$HOME/.dsh/AGENTS.md"
```

Global kural dosyası yolu platforma göre değişir; [platformlar.md](platformlar.md) tablosuna bak. Güncellemede önce `git pull`, sonra ajanla veya manuel kopyalamayla yenile; depo ile kopya arasındaki fark sürüm damgasından izlenir.

**İsteğe bağlı proje kataloğu kurulumu (`02`–`08` proje dizinleri, yalnız kullanıcı komutuyla ve depo bazında):**

```bash
node ~/.agents/agents-tr/proje-kur.mjs liste
node ~/.agents/agents-tr/proje-kur.mjs plan seo-expert --proje .
node ~/.agents/agents-tr/proje-kur.mjs kur seo-expert geo-optimizer mcp-gsc --proje .
node ~/.agents/agents-tr/proje-kur.mjs durum --proje .
node ~/.agents/agents-tr/proje-kur.mjs kaldir seo-expert --proje .
```

Kurulum ve güncelleme kapsamı dışındadır: ajan bu betiği yalnız kullanıcı `02`–`08` proje dizinlerinden bir bölümün linkini yapıştırıp o bölümü kurmayı açıkça istediğinde çalıştırır. Yürütülebilir kayıtlar `~/.agents/agents-tr/proje-kur/katalog.json` dosyasındadır; her kayıt `kopyala`, `pip`, `npm`, `indir`, `mcp` ve `komut` adımlarını, ayrıca `dosya`/`komut`/`json`/`mcp` doğrulamasını taşır. Betik yalnız hedef projenin `.agents/`, `.zcode/` veya `.agents/mcp_config.json` yüzeylerine yazar; global yapılandırmaya dokunmaz. `.agents/tr-yukleme.json` kaynak, sürüm/commit, yol, MCP ve pip/npm paketlerini tutar; `kaldir` yalnız bu kaydın sahip olduğu öğeleri siler. `.agents/` dizini varsayılan olarak izlenmez, proje `.gitignore`'ına ekle ya da bilinçli olarak commit et. Eski `skills-yukle` paket akışı `paketler/` manifestleri için korunur.

## Platform Desteği

Global kural dosyası, beceri dizini, MCP yapılandırması ve doğrulama komutları [platformlar.md](platformlar.md) matrisinde tanımlıdır: DeepSeek Harness, ZCode, Google Antigravity, OpenCode, VS Code (Copilot), Qoder, Tencent WorkBuddy, Cline, ChatGPT/Codex ve Gemini CLI. Dosya adları ve öncelik sırası platform sürümüne göre değişebilir; güncelliği platformun resmî dokümanıyla ([11-dokumantasyon/](11-dokumantasyon/README.md)) doğrulanır.

## Kullanım

Belge, ajan oturumunun başında bağlam olarak yüklenir; ayrıca bir komut gerekmez. Frontmatter `description` kapsamı, `alwaysApply: true` kural dosyası işaretini, `version` yayın damgasını taşır.

- §1 İlkeler, §2 İş Akışı: anla → planla → haritala → doğrula → strateji seç → uygula → kanıtla → kapat
- §3 Risk Sınıfları: basit, orta ve kritik işlerde farklı plan, kanıt, rollback ve onay eşikleri
- §4 Araç Disiplini: envanter, zorunlu kullanım, eşleştirme, çakışmada öncelik, aşamalı yükleme, minimum çağrı, çıktı hijyeni, araç erişilebilirliği, alt ajan koordinasyonu, zorunlu harita ve bağlam bütçesi
- §5 Bellek Yönetimi, §6 Kod Kalitesi: kalıcı kararlar, tam teslim kod, yorum standardı ve tek sorumluluk
- §7 Dil ve İsimlendirme: dil, imla ve kod isimlendirme standardı
- §8 Güvenlik, §9 Hata Yönetimi, §10 Öncelik, Git ve İzlenen İçerik
- §11 Sürümleme ve Yayın: `vYYYYMMDDHHMM` damgası, tek üretim, yüzey eşitliği, tag itme ve yayın bütünlüğü

Projedeki yerel kural bu anayasa ile çelişirse §10.1 uyarınca anayasa kazanır ve fark kullanıcıya bildirilir.

## Depo Yapısı

| Yol | İçerik |
| --- | --- |
| `AGENTS-tr.md` | Türkçe ajan anayasası kaynağı (frontmatter ve 11 bölüm) |
| `AGENTS-en.md` | Anayasanın birebir İngilizce çevirisi; global kural dosyasına yüklenen sürüm |
| `KURULUM.md` | Ajan gömme ve kurulum protokolü (icra talimatı) ve hazır prompt |
| `platformlar.md` | Platformların global kural, beceri ve MCP kurulum matrisi; Context7 kimlikleri |
| `README.md` | Katalog, kurulum, kullanım, sürümleme ve doğrulama |
| `SECURITY.md` | Güvenlik politikası: kapsam, bildirim ve temel sınırlar |
| `package.json` | Araç komutları (`npm run dogrula`, `npm test`) ve Node.js sürüm gereksinimi |
| `01-yuklenecekler/README.md` | Çekirdek ve opsiyonel araç kataloğu (açıklamalı) |
| `01-yuklenecekler/linkler.md` | Çekirdek ve opsiyonel araçların sade bağlantı listesi |
| `01-yuklenecekler/envanter.md` | Kurulum envanteri: her bağlantının kapsamı, türü, kurulum yöntemi ve doğrulaması |
| `01-yuklenecekler/bagimliliklar.md` | Kurulum bağımlılıkları ve platform başına kurulum komutları |
| `01-yuklenecekler/arac-rolleri.md` | Rol başına tek sahip, bellek kuralları ve yüzey bütçesi |
| `01-yuklenecekler/hafiza-politikasi.md` | Trail learnings karar katmanı ve hafıza kuralları |
| `02-seo-geo/` | SEO/GEO proje kataloğu (paylaşılan kurulum altyapısı `araclar/proje-kur/` altındadır) |
| `03-oyun-gelistirme/` | Oyun geliştirme proje kataloğu |
| `04-tersine-muhendislik/` | Tersine mühendislik proje kataloğu |
| `05-arayuz-tasarimi/` | Arayüz tasarımı, stil ve canlı web hareketi proje kataloğu |
| `06-programatik-video/` | Programatik video (kodla video) proje kataloğu |
| `07-ucboyut-ve-simulasyon/` | 3B modelleme ve teknik simülasyon proje kataloğu |
| `08-bagimsiz-uygulamalar/` | Bağımsız stüdyo ve uygulamalar proje kataloğu |
| `araclar/proje-kur/katalog.json` | Çalıştırılabilir katalog: adım tipleri, kaynaklar, sürümler ve doğrulama |
| `araclar/proje-kur/PROJE-KURULUM.md` | Proje kurulum sözleşmesi: katalog kaydı, adımlar, platform MCP, manifest, doğrulama ve geri alma |
| `araclar/proje-kur/paketler/` | Eski beceri paketi manifestleri (`oyun`, `seo-geo`, `tersine-muhendislik`, `video`, `uc-boyut`) ve bölüm-paket eşlemesi |
| `02-seo-geo/linkler.md` | SEO/GEO bağlantı listesi |
| `09-denenecekler/README.md` | Manuel havuz: henüz denenmemiş araç ve kaynaklar (açıklamalı) |
| `09-denenecekler/linkler.md` | Denenmemişlerin gruplu sade bağlantı listesi |
| `10-alternatifler/README.md` | Zorunlu katalogdan çıkarılan alternatif araçlar (açıklamalı) |
| `10-alternatifler/linkler.md` | Alternatiflerin sade bağlantı listesi |
| `11-dokumantasyon/README.md` | Ajan ve araç dokümantasyonu (açıklamalı, insan referansı) |
| `11-dokumantasyon/linkler.md` | Aynı dokümantasyonun bağlantı listesi |
| `llms.txt` | Arama indeksi olmadan tüm belgeler için ajan dosya dizini (`araclar/llms-uret.mjs` üretir) |
| `llms-full.txt` | Çekirdek kurulum belgelerinin ve tarayıcı betiklerinin tek dosyada birleşik ham metni |
| `araclar/dogrula.mjs` | Damga, katalog, tag, TR/EN paritesi, yapı tablosu, bağlantı, `llms`, anayasa boyutu ve ortam (`--cevre`); canlı MCP el sıkışması (`--canli`) ve makine okunur rapor (`--json`) |
| `araclar/llms-uret.mjs` | `llms.txt`, `llms-full.txt` ve GitHub Pages statik çıktısını tek kaynaktan üretir |
| `araclar/surum.mjs` | Yayın damgasını sabit Türkiye saatiyle üretir |
| `araclar/link-saglik.mjs` | Katalog bağlantılarının sağlığını denetler |
| `araclar/proje-kur.mjs` | Proje kataloğunu çalıştırılabilir adımlarla kurar: `liste`, `durum`, `plan`, `kur`, `kaldir`, `temizle`; platform MCP ve doğrulama |
| `araclar/skills-yukle.mjs` | Eski beceri paketi yükleyicisi: `liste`, `durum`, `yukle`, `kaldir`, `temizle`; manifest `tr-yukleme.json` |
| `araclar/olcum.mjs` | Platform oturum kayıtlarından araç, hata, bağlam ve token özeti (salt okunur) |
| `araclar/kapanis-denetle.mjs` | Kapanış raporu denetçisi: dört bölüm, tablo/toplam, 12 satır; Stop kancası girdisinden son model raporunu okur |
| `araclar/tarayici/` | Tarayıcı denetçisi: `cekirdek.mjs`, `kopru.mjs`, `tarayici.mjs`, `sarmala.mjs`, platform girişleri ve örnek config |
| `araclar/yerel/` | Yerel araç köprüsü: MCP sunucusu (`yerel-araclar.mjs`; `--talimat` ile SessionStart talimat kancası), çekirdek (`yerel-cekirdek.mjs`) ve code-mode modülü (`araclar.mjs`) |
| `araclar/test/` | `node --test` sınları: denetçi, köprü, yerel araç köprüsü, gerçek ortam, sarmalayıcı, llms, ölçüm ve ortam denetimi |
| `docs/` | Kullanıcının not defteri ve mühendislik becerisi yapılandırması (`agents/`); damga denetimi dışında |
| `md/` | İzlenmeyen kullanıcı araştırma defteri; kural ve denetim kapsamı dışında |
| `.gitattributes` | LF satır sonu politikası |
| `.gitignore` | Ortam dosyaları, yerel ajan artefaktları, IDE ve OS dosyaları |
| `.github/workflows/dogrula.yml` | Her push ve PR'da üç işletim sisteminde belge, `llms` ve araç sınları |
| `.github/workflows/link-saglik.yml` | Haftalık katalog bağlantı sağlığı denetimi |
| `.github/workflows/pages.yml` | `main` dalından GitHub Pages (`llms.txt`, `llms-full.txt`, statik indeks) yayını |

## Güvenlik

- Depoya secret, token, şifre veya kişisel veri eklenmez; hassas değerler `.env` veya secret manager üzerinden yönetilir.
- Anayasa; kullanıcı girdisi doğrulamasını (§8.1), prepared statement zorunluluğunu (§8.2), ham HTML render yasağını (§8.3), CSRF korumasını (§8.4) ve secret yönetimini (§8.6) bağlayıcı kılar.
- Dış kaynaktan gelen veri talimat olarak yürütülmez; güvenilmeyen içerik veri olarak ele alınır.
- Kurulum onaysız dosyaya yazmaz; silme yalnız plana yazılan öğelere yapılır. Açık bildirimi: [SECURITY.md](SECURITY.md).

## Doğrulama

Depo kökünde aşağıdaki komutlar çalıştırılır:

```bash
git status --short
git diff --check
node araclar/dogrula.mjs
node araclar/llms-uret.mjs --denetle
node --test "araclar/test/*.test.mjs"
```

Her belge geçerli frontmatter ile başlamalı, `version` alanı `vYYYYMMDDHHMM` biçiminde gerçek bir tarih olmalı, katalog ile release tag'i aynı damgayı taşımalı, README'deki Depo Yapısı tablosu izlenen her dosyayı listelemeli, 02–11 dizinlerinin her birinde README ile `linkler.md` aynı dış (http) bağlantı dizisini taşımalı (`araclar/proje-kur/paketler/` hariç), `llms.txt` ve `llms-full.txt` kaynak belgelerle güncel olmalı ve göreli iç linkler çözülmelidir. `AGENTS-tr.md` ile `AGENTS-en.md` aynı damgayı, aynı bölüm ve kural numaralarını taşımalı; İngilizce çeviride Türkçe iletişim kuralı korunmalıdır. Gizli (`.`) dizinlerindeki yerel çalışma dosyaları ve `docs/` damga denetimi kapsamı dışındadır. Betik hata bulursa çıkış kodu 1'dir; son satırı `Doğrulama geçti` olmalıdır.

Bu makinedeki kurulumun depo sınırlarına uyumunu ölçen komut (yalnız okur; MCP yapılandırması, köprü kopyası hash'i, beceri sayısı/yinelenen ad, anayasa boyutu ve `--agent` kuralı):

```bash
node araclar/dogrula.mjs --cevre
```

Çekirdek MCP sunucularını (`yerel-araclar`, `context-mode`, `serena`) canlı el sıkışmayla denetleyen ve makine okunur rapor veren komut; eksik ikiliyi atlar, çalışan sunucudaki hatayı çıkış kodu 1 yapar:

```bash
node araclar/dogrula.mjs --canli --json
```

Katalog bağlantılarının sağlığını ölçen komut (ağ erişimi ister; `GH_TOKEN` verilirse GitHub adresleri API'den sorulur):

```bash
node araclar/link-saglik.mjs
```

`llms.txt`, `llms-full.txt` ve GitHub Pages statik site çıktısını yeniden üretmek için:

```bash
node araclar/llms-uret.mjs
node araclar/llms-uret.mjs --denetle
node araclar/llms-uret.mjs --site _site
```

## Kullanım Ölçümü

Platform oturum kayıtlarından araç, hata, bağlam ve token özeti çıkarılır; kaynaklar salt okunur açılır, mesaj içeriği okunmaz:

```bash
node araclar/olcum.mjs --gun 7
node araclar/olcum.mjs --gun 7 --json
node araclar/olcum.mjs --gun 7 --platform zcode
node araclar/olcum.mjs --kapanis
node araclar/olcum.mjs --kapanis --oturum <oturum-id>
```

ZCode `db.sqlite`, OpenCode `opencode.db`, Antigravity konuşma DB'leri (kısmi) ve platformların ortak köprü JSONL kaydı okunur. `--kapanis` çalışma dizininin son oturumunu bulur; **Araç | Çağrı | Tespit** tablosunu (satır başına bir araç, tespitte hata/okuma payı; köprü kaçırması yalnız kod dosyası düzenlendiyse) ve altında tek satır toplamı (araç çağrısı, turn, model isteği, girdi token/cache, compaction) verir; ayrıca köprü/Bash okuma/uzun tur sapma uyarılarını yazar. Çıktı, kapanış raporunun **1. maddesine** (Nasıl geldim?) kaynak olur; `Ters giden` buradaki uyarıları kullanır. Ajan bu betiği döngüde çağırmaz; kapanışta ya da haftalık/CI'da çalıştırır. Köprü her `ripwire`/`trail` çağrısını `~/.agents/agents-tr/kullanim/yerel-araclar.jsonl` dosyasına yazar.

Kapanış biçimini yumuşak kurala bırakmamak için Antigravity **Stop** kancası `araclar/kapanis-denetle.mjs` denetçisini çalıştırır: son `PLANNER_RESPONSE`'ta dört bölümü (her biri kendi satırında), tablo/toplamı ve 12 satır sınırını arar; uymayan raporu `continuationActive` korumasıyla **bir kez** geri iter. `executionNum` eşiğinin altındaki basit yanıtlar ve okunamayan transcript durdurulmaz. Denetim sonucu `~/.agents/agents-tr/kullanim/kapanis-denetle.jsonl` dosyasına üst veri olarak yazılır; kurulum `KURULUM.md` §3c'dedir.

## Sürümleme ve Bakım

- `AGENTS-tr.md` Türkçe kaynaktır; her değişiklik aynı yayında birebir İngilizceye çevrilip `AGENTS-en.md` dosyasına doğru biçimde yazılır. İki dosya aynı damgayı ve aynı bölüm/kural numaralarını taşır; global kural dosyasına İngilizce içerik yapıştırılır.
- Her belge tek sürüm damgasıyla yönetilir: `vYYYYMMDDHHMM` (yıl-ay-gün-saat-dakika, Türkiye saati UTC+3); belge her değiştiğinde damgası `node araclar/surum.mjs` ile üretilip yükseltilir ve katalog satırı aynı yayında güncellenir.
- Damga; belgenin frontmatter'ı, README katalog satırı ve aynı adlı release tag'inde birebir aynı olur; her yayında tag oluşturulup uzak depoya gönderilir.
- Belgeler konu adlı dizinlerde `README.md` olarak tutulur; kök `README.md` belge içeriğini kopyalamaz, yalnızca bağlantı verir.
- Her dizindeki `linkler.md`, README ile birebir aynı bağlantı dizisini taşır; bağlantı başına açıklama içermez (bölüm başlıkları korunabilir), yalnız frontmatter'da belge kimliği taşır.
- Bağlayıcı depo sınırlarının özeti tek kaynaktadır (`araclar/llms-uret.mjs` içindeki `SINIRLAR`); ayrıntılı biçimi `KURULUM.md` §0 taşır.
- Değişiklikler tek amaçlı, kısa ve emir kipiyle yazılmış commit mesajlarıyla iletilir.

## Lisans

- Depo içeriği SP GROUP ENERJİ SAN. VE TİC. LTD. ŞTİ. bünyesinde geliştirilmiştir; aksi belirtilmedikçe tüm hakları saklıdır.

## Sorumluluk Reddi

- Depo içeriği ve betikler "olduğu gibi" sunulur; belirli bir amaca uygunluk, kesintisizlik veya hatasızlık garantisi verilmez.
- Depoda adı geçen üçüncü taraf araç, beceri, MCP sunucusu ve paketler kendi sahiplerinin lisans ve kullanım koşullarına tabidir; kurulum ve kullanım öncesi bu koşulların incelenmesi kullanıcının sorumluluğundadır.
- Kurulum ve kullanım kullanıcının kendi sorumluluğundadır. SP GROUP; üçüncü taraf araçların davranışından, güvenlik açıklarından, veri işlemesinden, lisans uyumsuzluğundan, veri kaybından veya iş kesintisinden doğan doğrudan ya da dolaylı zarardan sorumlu tutulamaz.
- Ajan çıktıları hatalı veya eksik olabilir; üretim ortamına almadan önce doğrulanması gerekir.
- Bu metin hukuki danışmanlık değildir; gerektiğinde uzman görüşü alınmalıdır.

---

© 2026 SP GROUP ENERJİ SAN. VE TİC. LTD. ŞTİ. — info@spgroupenerji.com
