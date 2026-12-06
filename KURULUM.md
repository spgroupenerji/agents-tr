---
description: "Ajan gömme ve kurulum protokolü: depo bağlantısı verildiğinde anayasayı ve zorunlu araçları platformun global ortamına kuran icra adımları ve kopyala-kullan hazır prompt."
version: "v202612060340"
---

# Ajan Gömme ve Kurulum Protokolü

> Bu dosya bir ajana verilen **icra talimatıdır**. Kullanıcı bu deponun bağlantısını verip "buradakileri yükle" dediğinde ajan bu protokolü uygular.
> Anayasa kaynağı: [AGENTS-tr.md](AGENTS-tr.md) (Türkçe) · Global kurulum kaynağı: [AGENTS-en.md](AGENTS-en.md) (birebir İngilizce çeviri) · Envanter: [01-yuklenecekler/envanter.md](01-yuklenecekler/envanter.md) · Platform matrisi: [platformlar.md](platformlar.md) · Hazır prompt: §11

## 0. Kapsam ve değişmezler

- **Yüklenenler:** `AGENTS-tr.md` anayasasının birebir İngilizce çevirisi olan `AGENTS-en.md` + `01-yuklenecekler/` envanterindeki araçlar.
- **Çeviri eşitliği:** `AGENTS-tr.md` Türkçe kaynaktır, `AGENTS-en.md` onun birebir çevirisidir; iki dosya aynı damgayı ve aynı bölüm/kural numaralarını taşır. Global kural dosyasına İngilizce dosyanın içeriği yazılır.
- **Platform kapsamı (yalnız kendi platformu):** Kullanıcı açıkça "bilgisayardaki tüm kurulu ajan/araçlar için kur" gibi bir ifade kullanmadıkça ajan kurulum ve güncellemeyi **yalnızca kendi çalıştığı aktif platform** için yapar; makinedeki diğer platformların kural, beceri veya MCP yapılandırmalarına dokunmaz.
- **Çoklu platformda gerçek kurulum şartı:** Kullanıcı bilgisayardaki tüm kurulu ajan/araçlar için kurulum veya güncelleme isterse ajan önce makinede **gerçekten kurulu olan** platformları doğrular (`platformlar.md` tespit işaretleri + kurulu ikili/komut varlığı) ve **yalnız kurulu olan platformlar** için kurulum yapar. Tarama, platform matrisinde satırı olan platformlarla sınırlıdır; kurulu olmayan ya da matriste olmayan platform için (ör. Claude Code, Cursor) dizin açılmaz, komut çalıştırılmaz.
- **Platforma göre esnek kurulum:** `platformlar.md` tablosu ve envanterdeki platforma özel komutlar başlangıç referansıdır, donmuş reçete değildir. Kodlama araçları güncellendikçe kural yolu, skill konumu, MCP yapılandırması ve kurulum CLI'ları değişebilir; ajan her aracı önce **kendi platformunun güncel kurulum becerisi (`skill`), o yetersiz kalırsa aracın resmî dokümantasyonu** uyarınca platformuna en uygun yöntemle kurar veya günceller.
- **Bağlayıcı depo sınırları (atlanamaz):** Kurulum mekaniği platforma göre esnek olsa da aşağıdaki özelleştirmeler ve sınırlar kesinlikle atlanamaz:
  1. **Güncel kararlı sürüm ve sessiz başlangıç:** Her `npm`/`uv`/`pip` kurulumu, kurulum anında resmî kayıt defterinden çözülen en güncel kararlı sürümle yapılır; çözülen sürüm komuta yazılır ve rapora kaydedilir. Yüzen `@latest`, sürümsüz `npx -y <paket>`, sürümsüz `uvx <paket>` ve sürümsüz `git+https://…` kullanılmaz. Envanter satırındaki sürüm son doğrulanan referanstır; satır kurulan sürümle güncellenir. Bilinen sorun notu olan satır, sorunadan etkilenmeyen en güncel sürümü alır. Telemetri, kullanım istatistiği ve otomatik güncelleme denetimi her araçta varsayılan olarak kapatılır (aracın kendi bayrağı ya da ortam değişkeniyle).
  2. **Chrome DevTools MCP (ana tarayıcı yapısı):**
     - Ajanlar yalnız kullanıcının onlara **ayırdığı Chrome'u** (`uygulama`) kullanır. Kullanıcının kişisel Chrome'u hiçbir zaman başlatılmaz, bağlanılmaz, kapatılmaz.
     - Denetçi (`araclar/tarayici/tarayici.mjs`) `uygulama`'yı `--remote-debugging-port` ile ve `--user-data-dir` **olmadan** başlatır; böylece ayrılan Chrome kendi profilini kullanır, ek profil açılmaz. `sarmala.mjs` tarayıcı başlatmaz: chrome-devtools-mcp'ye gecikmeli köprü üzerinden `--browserUrl` ile bağlanır (başlatma modu asla kullanılmaz; o mod tarayıcının kendi profilini kullanmaz). Tarayıcı ilk araç çağrısında tembel başlatılır; `chrome-devtools` **görev aracıdır, her platformda kapalı yazılır** ve tarayıcı görevinde `kategori.mjs ac tarayici` ile açılır.
     - Koruma: port sahibi `uygulama` değilse bağlanma reddedilir; `kapat` yalnız denetçinin **başlattığı** ve yürütülebilir yolu doğrulanan sürece uygulanır, kullanıcının elle açtığı (benimsenen) örnek hiçbir zaman kapatılmaz; süreç adıyla öldürme, `--autoConnect` ve `--channel` yasaktır. `tarayici.json` içinde `yasakUygulama` (kişisel Chrome yolu) verilmişse o dosyaya eşleşen işleme asla dokunulmaz. Port haritası IPv6 dinleyicileri de görür ve sağlık yoklaması `127.0.0.1` ile `::1` üzerinden yapılır: Chrome, `127.0.0.1` doluyken `[::1]`'e düşer ve yine benimsenir. İki ajan aynı anda ilk örneği açmak isterse kayıt dosyası kilidi tek açılışı garanti eder.
     - Eşzamanlılık: varsayılan **tek paylaşımlı örnek** — tüm ajanlar kullanıcının ayırdığı Chrome'un **tek örneğini, kendi profiliyle** paylaşır (kullanıcının o Chrome'daki girişleri ajanlar tarafından kullanılır; izole profil açılmaz). Sayfa sahipliği: her ajan ilk tarayıcı çağrısında `new_page` ile kendi sekmesini açar, yalnız dönen `pageId` ile çalışır ve iş bitince yalnız o sayfayı `close_page` ile kapatır; `list_pages`'te görünen başka sayfalara (kullanıcının ya da başka ajanın) dokunulmaz. chrome-devtools-mcp'nin sayfa kimliği yönlendirmesi (`--pageIdRouting`, varsayılan açık) bunu mümkün kılar; `arkaPlanSekmeleri` (varsayılan doğru) ajan sekmelerini arka planda açar, kullanıcının işini bölmez. Sert duvar yoktur: aynı profil paylaşılırken yalıtım bu kurala dayanır. Ayrı örnek gerektiğinde `tarayici.mjs ac --ayri --sahib <ajan>` (ajan başına sabit profil + kendi portu). `ac --sahib <kimlik>` ile alınan örnek, başka kiracılar varken `kapat --sahib <kimlik>` ile kapatılmaz; yalnız kira bırakılır.
     - Port şeması: ayrılan Chrome `chromePortlari` (varsayılan **9222–9228**) aralığını kullanır; köprüler bu aralığa asla girmez. Köprü portları ajan başına sabittir (`kopruBaslangiclari`, her ajan 4 ardışık port): **DSH 9232–9235, ZCode 9236–9239, Antigravity 9240–9243, OpenCode 9244–9247**; kimliksiz ya da taşan oturumlar `genelKopruPortlari` (varsayılan 9248–9260). Ajan kimliği platform MCP girdisine `env.TARAYICI_AJAN` (`dsh` | `zcode` | `antigravity` | `opencode`) olarak yazılır. `~/.agents/tarayici.json` içeriği Aşama 3a'da seçilir; betikler `~/.agents/agents-tr/tarayici/` içine kopyalanır; MCP girdisi hiçbir zaman depo klonunu göstermez. Windows'da `tarayici.ps1`, macOS/Linux'ta `tarayici.sh` ya da doğrudan `node tarayici.mjs` kullanılır.
  3. **jev-ultrafast (destek güç):** `uv tool install --with-executables-from browser-harness "git+https://github.com/browser-use/jev-ultrafast@<envanterdeki commit>"` ile kurulur; çalıştırılırken kişisel Chrome profiline asla bağlanmaz, yalnız `tarayici.mjs ac --sahib jev` ile alınan örnek üzerinden `BU_CDP_URL=http://127.0.0.1:<port>` ile bağlanır ve iş bitince kirası bırakılır. `browser-harness-mcp` MCP olarak kaydedilmez. Chrome DevTools destek görevinde kullanılır; tek başına çalıştırılmaz, MCP girdisi yoktur; kişisel/gizli veri ve parola içeren sayfada kullanılmaz (sayfa metni ve yazılan değerler TypeSafe/metin modeline gider). `BH_TELEMETRY=0`.
  4. **Trail-Code:** yalnız `trail build` + ajan yüzeyi yerel araç köprüsü (MCP girdisi `yerel-araclar`: `trail` aracı) + proje `AGENTS.md` bölümü kurulur; ayrı `trail mcp` girdisi kurulmaz (tek yüzey). `trail init` yalnız `--agents agents --no-global --no-mcp --no-hooks --team` ile çalıştırılır (yalnız sana kalsın istenirse `--team` yerine `--just-me`). Açık ajan kimliği verilmelidir: seçim "yerine geçer" ve `--yes` tek başına makinede algılanan her ajanı bağlar. Hook kurulmaz; `trail blast` kullanılmaz (etki alanı ve test seçimi ripwire'ındır). Kök `AGENTS.md` bulunmayan ya da yasaklanan depoda (ör. bu depo) `trail init` çalıştırılmaz.
  5. **ripwire:** yalnız CLI + beceri kurulur; `skills/install.sh` açıktan verilen hedef yola kurulur, `--hook` kullanılmaz; `--opencode` hedefi kullanılırsa `--no-hook-legend-seen` eklenir. Ajan yüzeyi yerel araç köprüsü (`ripwire` aracı); ayrı MCP sunucusu kurulmaz.
  6. **context-mode:** hook olarak kurulmaz (resmî PostToolUse hook'u dahil); yalnızca talep anında `context-mode server` alt komutuyla çalışır. Code Mode'da uzun araç çıktıları özetle değiştirilebilir: sayı, hash ve tam liste gerektiren kanıt Bash ile teyit edilir.
  7. **Araç sahipliği ve varsayılan küme:** her rolde tek sahip olur ([arac-rolleri.md](01-yuklenecekler/arac-rolleri.md)). Varsayılan açık yalnız `context7` + **yerel araç köprüsü** (`yerel-araclar`; dört araç: `yerel_durum`, `ripwire`, `trail`, `kategori`). Görev anında açılır: `tarayici` (chrome-devtools), `ofis` (docling, officecli), `baglam` (context-mode), `kod-gorev` (serena), `video`/`tersine-muhendislik`/`seo-geo`/`oyun` MCP'leri ve görsel/veri grubu (inkscape, blender, geo-mcp, mcp-gsc); Craft Anything her platformda kapalıdır. DSH tam şemada yalnız `context7` + `yerel-araclar` açık yazılır. CLI araçları global kurulur, 0 bağlam taşır; beceri paketleri `~/.agents/skills-packs/` altında durur ve `skills-yukle.mjs` ile yalnız çalışılan deponun `.agents/skills` dizinine kopyalanır. **Tetikleyici taşıyıcısı:** araç açıklamaları şemayı erteleleyen platformda karar anında görünmez; ZCode ayrıca MCP `instructions` alanını modele iletmez (2026-12-02 oturum ölçümü). Bu yüzden yerel araç köprüsünün talimatı ZCode'da `SessionStart` kancasıyla taşınır (Aşama 3, 5); Antigravity ve OpenCode'da eşdeğer taşıyıcı doğrulanmadı, oralarda kanca kurulmaz ve bu durum rapora yazılır.
  8. **Ad normalleştirmeleri:** `godot-export-game` (mevcut Blender `godot-export` ezilmez) ve `vibesec` korunur.
  9. **Otomatik kurucular sınırlı:** bir kurulum komutu algıladığı tüm ajanlara yazıyorsa yalnız tek hedefe yazan bayrakla çalıştırılır: beceri kurucusunda hedef kanonik `~/.agents/skills`, MCP/eklenti kurucusunda etkin platformdur. Böyle bir bayrak yoksa komut çalıştırılmaz, eşdeğer elle adım uygulanır (`ctx7 setup` yerine elle MCP girdisi).
  10. **MCP komut yolu mutlak:** her MCP girdisinin `command` değeri kurulum sırasında `command -v` / `Get-Command` ile çözülüp mutlak yola yazılır; gerekirse girdiye `env.PATH` eklenir. Grafik arayüzden başlayan ajanlar kabuk PATH'ini görmez.
  11. **Beceri tek kök:** ZCode, DSH, OpenCode, Antigravity ve Qoder global `~/.agents/skills` kökünü okur (Antigravity 2026-12-03 dil sunucusu günlüğü, Qoder `user-agents` kaynağı + uyumluluk belgesi; diğer üçü belgelenmiş). Beceriler yalnız buraya kurulur; `~/.gemini/config/skills` yalnız Antigravity eklenti becerileri içindir. WorkBuddy bu kökü okumaz: kendi `~/.workbuddy/skills` dizini (proje: `.workbuddy/skills`) kanonik köke **dizin bağlantısıyla** bağlanır (tarayıcısı symlink izler), gerçek kopya yalnız eklenti/pazar becerisinde olur. Platform dizinlerindeki kanonik kopya ve gereksiz bağlantılar kaldırılır; eklenti becerileri korunur. Çalıştırılabilir biçimi (MCP/CLI) olan araç skill olarak kurulmaz; etkin olmayan harici beceri setleri `~/.agents/skills-packs/<paket>/` altında tutulur ve etkin köke yalnız seçili beceriler kopyalanır.
  12. **Global kural dosyası:** yalnız `AGENTS-en.md` içeriği yedek alınarak sıfırdan ve birebir yazılır; ikinci kural katmanı eklenmez.
  13. **Kapsam dışı (yalnız kullanıcı incelemesi):** `03-denenecekler/` ve `04-alternatifler/` kurulmaz, değiştirilmez ve kurulum sırasında açılmaz; ajan odak kaybı olmaması için bu dizinleri okumaz. Yalnız kullanıcı silme istediğinde eşleşme için `linkler.md` ad listeleri okunur, `README.md` dosyaları açılmaz. Envanterde `doğrulanmalı` satırları kurulmaz.
- **Plan → onay → uygula:** Kurulum üç adımlıdır. (1) **Plan:** tespit edilen platform, kurulacak/güncellenecek/atlanacak satırlar, yazılacak/yedeklenecek/silinecek her dosya ve çalıştırılacak komutlar listelenir. (2) **Onay:** kullanıcı açıkça "onaysız kur" demedikçe plan görmeden hiçbir dosyaya yazılmaz, hiçbir süreç başlatılmaz. (3) **Uygulama:** plan olduğu gibi uygulanır; sapma gerekiyorsa durulur ve raporlanır. Yalnız şu durumlarda onay beklemeden durulur: aktif platform belirsiz, yedek alınamıyor, Chrome seçimi belirsiz.
- **Silme kuralı:** Silme yalnız plana yazılan ve şu iki kümeden birine giren öğeler için yapılır: `03-denenecekler/` ve `04-alternatifler/` listelerindeki araçların MCP girdileri, hook'ları ve becerileri; envanterde olmayan ve kullanıcı tarafından bırakılmış kayıtlar (yedek alındıktan sonra). 03/04 eşleşmesi yalnız `linkler.md` ad listelerinden yapılır; `README.md` dosyaları okunmaz. `.env`, kullanıcı verisi ve çalışma dosyaları silinmez.
- **Depo salt kaynaktır:** kurulum sırasında depo dosyaları değiştirilmez; değişiklik depoda yapılıp kurulum yenilenir.
- **İdempotent:** protokol kaç kez çalıştırılırsa çalıştırılsın aynı sonuç üretilir; yedek adı `<ad>.yedek-<damga>-<pid>` biçimindedir; her hedefte en yeni iki yedek saklanır.
- **Varsayım yasağı:** platform, yol, sürüm, komut veya davranış konusunda şüphe varsa ya da bir adım hata verirse, önce aracın kendi kurulum skill'i, yetmezse aracın resmî dokümanının yalnız ilgili bölümü okunur; kurulum için web araması yapılmaz. Doğrulanamıyorsa adım atlanır ve rapora yazılır. Tahminle ilerlenmez.
- **İşletim sistemi:** Önce OS belirlenir (`uname -s` veya `$env:OS`); [platformlar.md](platformlar.md) yolları bu OS'e göre çözülür (Unix eşlemesi bölümü).
- **Dil:** rapor ve kurulum günlüğü Türkçe yazılır.
- **Bilgi kaynağı:** kurulumda sıra aracın kendi kurulum skill'i → resmî dokümandır. Platform dokümanı için [platformlar.md](platformlar.md) içindeki Context7 kimlikleri ve `llms.txt` uçları kullanılır. Aracın resmî dokümanı yalnız gerektiğinde tek bölüm için açılır, taranmaz.

## 1. Aşama −1 — Önkoşul denetimi

1. Aşağıdaki tabloyu ölç; sonucu plana yaz. Zorunlu bir gereksinim eksikse dur ve raporla; satıra özel bir gereksinim eksikse yalnız o satırı atla.

| Gereksinim | En az | Nasıl bulunur | Kim gerektirir |
| --- | --- | --- | --- |
| Node.js | 22.13 | `node --version` | depo araçları, npm ile kurulan her araç |
| git | güncel bir sürüm | `git --version` | kaynak edinme |
| FFmpeg | güncel kararlı | `ffmpeg -version` | video ve ses üretimi: OpenMontage, brag, lemo-opuscar, teardown |
| uv | güncel bir sürüm | `uv --version` | envanterdeki `uv tool install` / `uvx` satırları |
| Python 3 | 3.10 (jev-ultrafast için 3.12) | `python3 --version`; Windows `py --version` | Python bağımlı satırlar |
| Ajan için ayrılmış Chrome (test Chrome) | kullanıcı tarafından ayrılmış kurulum; profil paylaşımı için Chrome for Testing | Aşama 3a'da seçilen `uygulama` yolunun varlığı | Chrome DevTools MCP, jev-ultrafast |

2. Satıra özel önkoşullar (Blender, Krita, Inkscape, CMake 3.24+, `make`) yalnız ilgili envanter satırında denetlenir.
3. Platform başına doğrulanmış kurulum komutları: [01-yuklenecekler/bagimliliklar.md](01-yuklenecekler/bagimliliklar.md). Eksik paketin kurulumu platformun paket yöneticisiyle yapılır (macOS `brew install`, Debian/Ubuntu `apt install`, Fedora `dnf install`, Windows `winget install`). Paket yönetiminde bulunmayan resmî yükleyiciler (uv, Chrome for Testing) yalnız kullanıcı onayıyla çalıştırılır.

## 2. Aşama 0 — Platform tespiti ve plan

1. **Varsayılan kapsam (yalnız kendi platformu):** Kullanıcı bilgisayardaki tüm kurulu ajan/araçlar için kurulum istemediyse ajan önce kendi çalıştığı **aktif platformu** belirler (oturum/ortam değişkenleri `DSH_*`, `CODEX_HOME` vb. ya da kendi çalışma bağlamı) ve yalnız o platform için devam eder. **Aktiflik işareti** (hangi platform içinde çalışıyorsun) ile **kurulum işareti** (makinede ne kurulu) ayrı tutulur: bir yapılandırma dizininin varlığı tek başına o platformun kurulu ya da etkin olduğu anlamına gelmez. Aktif platform belirlenemezse kullanıcıya tek soru sorulur; cevap yoksa dur ve raporla.
2. **Çoklu platform kapsamı (yalnız açıkça istendiğinde):** Kullanıcı tüm ajan/araçlar için kurulum belirttiyse ajan kullanıcı ana dizinindeki platform dizinlerini (`.dsh`, `.zcode`, `.gemini`, `.config/opencode`, `.agents`) ve kurulu komut/ikilileri (`Get-Command` / `command -v`) tarayıp **gerçekten kurulu olan** platformları çıkarır; kurulu olmayanları atlar ve raporda "kurulu değil — atlandı" olarak bildirir.
3. Platform matrisindeki hücre "doğrulanmalı" ise önce platformun kendi kurulum becerisini (`skill`), yetmezse ilgili resmî dokümanını oku ve yolu teyit et. Teyit edilemezse o platformu atla veya dur ve raporla.
4. **Plan çıkar:** envanterdeki her satır için mevcut durumu tespit et (kurulu mu; resmî kaynaktan bakılan en güncel kararlı sürümden eski mi) ve satırı `kur` / `güncelle` / `atla` olarak işaretle. Yazılacak, yedeklenecek ve silinecek her dosyayı ve çalıştırılacak her komutu listele. Plan kullanıcıya gösterilir; onay gelmeden sonraki aşamalara geçilmez.

## 3. Aşama 0.5 — Kaynak edinme (fail-closed)

1. Terminal/Git erişimi varsa benzersiz geçici dizin aç (`mktemp -d` veya `$env:TEMP\agents-tr-<GUID>`). Kullanıcı sürüm verdiyse o `vYYYYMMDDHHMM` etiketi, vermediyse uzak depodaki en yeni etiket kullanılır; hareketli `main` dalı kurulum kaynağı olarak kullanılmaz: `git ls-remote --tags origin` ile etiketler listelenir, `git clone --depth 1 --branch <damga> <depo> <dizin>` ile klonlanır, ardından `git -C <dizin> fetch --depth 1 origin "+refs/tags/*:refs/tags/*"` ile tüm yayın etiketleri alınır (sığ klon yalnız seçilen etiketi getirir; 3. adımdaki doğrulama her belgenin kendi etiketini arar).
2. Doğrula: `git remote get-url origin` kullanıcının verdiği URL ile eşit; `git rev-parse HEAD`, `git ls-remote origin refs/tags/<damga>` değerinin işaret ettiği işleme eşit; `git status --porcelain` boş.
3. `node araclar/dogrula.mjs` çalıştır; çıkış kodu 0 değilse dur.
4. Terminal erişimi yoksa ya da GitHub `/blob/` alt sayfaları okunamıyorsa arama motoru kullanma; doğrudan `https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/llms-full.txt` (veya `https://spgroupenerji.github.io/agents-tr/llms-full.txt`) üzerinden belgeleri çek.
5. Herhangi bir doğrulama adımı hata verirse kuruluma devam etme; yedeği geri yükle, dur ve raporla.
6. Yerel kurulumda tek kaynak bu temiz klondur; çalışma ağacındaki yerel kopya kullanılmaz.

## 4. Aşama 1 — Yedekleme

1. Hedef global kural dosyası varsa aynı dizine `<ad>.yedek-<damga>-<pid>` olarak kopyala. Damga: `vYYYYMMDDHHMM`, Türkiye saati (UTC+3), çalıştırma anında tek üretim.
2. Yedek alınamazsa kuruluma devam etme; nedeni raporla.
3. Yazılacak her yapılandırma dosyası (MCP yapılandırması, hook ayarları) için de aynı biçimde yedek alın; yedek yolları ve saklanan yedek sayısı Aşama 5 raporuna yazılır.
4. Saklama: aynı hedefte en yeni iki yedek kalır — bu çalıştırmanın açtığı yedek ve ondan bir önceki. Adaylar yalnız aynı dizindeki `<ad>.yedek-*` dosyalarıdır; hedef dosyanın kendisi ve desen dışı dosyalar dokunulmaz. Sıralama dosya yazma zamanına (UTC) göre azalan, eşitlikte ada göre; en yeni ikisinin dışındakiler silinir ve silinenler adlarıyla raporlanır. Silme başarısızsa dur ve raporla.

## 5. Aşama 2 — Anayasayı (İngilizce çeviriyi) sıfırdan yaz

1. `AGENTS-en.md` içeriğini oku (Türkçe `AGENTS-tr.md`'nin birebir İngilizce çevirisi).
2. Hedef global kural dosyasını **tamamen yeniden yaz**: eski içerikten hiçbir satır kalmaz; ekleme, çıkarma veya uyarlama yapılmaz, birebir kopyadır; kaynak `AGENTS-en.md` dosyasıdır. Makineye özel ekleme, ikinci kural katmanı ve not satırı yazılmaz.
3. Doğrula: `AGENTS-en.md` ile hedef için SHA256 eşit (`Get-FileHash -Algorithm SHA256` / `shasum -a 256` / `sha256sum`); satır sayısı eşit; hedef dosyada eski sürümden kalma işaret yok.
4. Doğrulama başarısızsa yedeği geri yükle, dur ve raporla.

Kural dosyası yolu platforma göre değişir; [platformlar.md](platformlar.md) **Global kural dosyası** sütunundaki yolu kullan.

## 6. Aşama 3 — Yetenek kurulumu

1. [01-yuklenecekler/envanter.md](01-yuklenecekler/envanter.md) dosyasını oku.
2. Plan'daki sırayla uygula. Envanterdeki platforma özgü komutlar (`Claude Code:`, `Codex:`, `--ai <etkin ajan>` vb.) yalnız o platform Aşama 0'da seçili hedefse çalıştırılır.
3. Her satırı türüne göre **kur veya güncelle**:
   - `skill`: benzersiz geçici dizine klonla (`git clone --depth 1`), kaynak commit'i not edin, `SKILL.md` ve eşlik eden dosyaları kanonik `~/.agents/skills/<ad>/` altına **dizini tamamıyla değiştirerek** kopyala (eski dosya kalması yok); geçici dizini hata olsa da sil. Beceri tek kök kuralına uy (§0, 11).
   - `MCP`: platformun MCP yapılandırma dosyasına `{command, args}` girişi ekle; aynı adlı eski girişi ez. `command` mutlak yoldur; paket sürümü kurulum anında resmî kaynaktan çözülen en güncel kararlı sürümdür ve envanter satırı güncellenir. Varsayılan kapalı görev araçları girdiyi `disabled: true` (platform sözlüğüne göre karşılığı) ile alır.
   - `CLI`: envanterdeki komutu çalıştır, ardından `command -v` (Unix) veya `Get-Command` (Windows) ile doğrula.
   - `kütüphane`, `site`, `veri`: kurulum yok; Aşama 4'e bırak.
4. **Chrome DevTools MCP satırı** için önce aşağıdaki **Aşama 3a** uygulanır: Chrome seçimi zorunlu sorudur; seçim yoksa satır kurulmaz ve bu duruma rapora yazılır. Seçim `~/.agents/tarayici.json` içine yazılır (yazım öncesi yedek): (1) ajan için ayrılan Chrome (`uygulama`, mutlak yol), (2) kişisel Chrome yolu (`yasakUygulama`), (3) port alanları `chromePortlari`, `kopruBaslangiclari`, `genelKopruPortlari` ve `arkaPlanSekmeleri` (kullanıcı değiştirmek istemedikçe varsayılan), (4) isteğe bağlı `chromeDevtoolsYolu`: kurulu `chrome-devtools-mcp` paketinin giriş dosyası (`npm root -g` ile bulunur); yazılırsa sarmalayıcı paketi doğrudan Node ile başlatır, yazılmazsa kurulu komutu PATH'te ve Windows npm genel dizininde arar, bulamazsa sürümlü npx kullanır. Depodaki `araclar/tarayici/` dizininin tamamı `~/.agents/agents-tr/tarayici/` içine kopyalanır; MCP girdisi `{command: <node mutlak yolu>, args: [<kalıcı yol>/sarmala.mjs], env: {TARAYICI_AJAN: <etkin platformun kimliği>}}` olur (DSH `dsh`, ZCode `zcode`, Antigravity `antigravity`, OpenCode `opencode`). Örnek: [araclar/tarayici/tarayici.ornek.json](araclar/tarayici/tarayici.ornek.json).
5. **Trail-Code satırı** için bkz. §0 (4). Learnings kapsamı aynı `trail init` komutunda seçilir: `--team` (`.trail/` commit'lenir; ekip ve tüm makineler taşır) ya da `--just-me` (git görmez, learnings `~/.trail` içinde kalır). Kullanıcı seçmezse `--team` uygulanır, çünkü learnings böylece tüm platformlar ve makineler arasında taşınır. **Yerel araç köprüsü:** `araclar/yerel/` dizininin tamamı `~/.agents/agents-tr/yerel/` içine kopyalanır; platformun MCP yapılandırmasına `yerel-araclar` girdisi `{command: <node mutlak yolu>, args: [<kalıcı yol>/yerel-araclar.mjs]}` olarak eklenir; ayrı `trail` MCP girdisi varsa kapatılır (tek yüzey). **ZCode talimat kancası:** ZCode araç şemalarını erteler (bağlamda yalnız adlar) ve MCP `instructions`'ı modele iletmez; talimat yalnız `SessionStart` kancasıyla ulaşır. `~/.zcode/cli/config.json` içine (yazım öncesi yedek) `hooks.enabled: true` ve `hooks.events.SessionStart` altına `{matcher: "startup|clear|compact", hooks: [{type: "process", command: <node mutlak yolu>, args: [<kalıcı yol>/yerel-araclar.mjs, "--talimat"], timeoutMs: 5000}]}` yazılır; aynı betiği gösteren eski kanca ezilir, eklenti kancalarına dokunulmaz. Talimatın tek kaynağı köprüdür (`TALIMAT`); metin kopyalanmaz, kural dosyasına yazılmaz.
6. Envanterde kurulum alanı `doğrulanmalı` olan satırı **kurma**; rapora "atlandı" olarak yaz.
7. Yalnızca resmî dağıtım yöntemini kullan (`npm`, `uv`, `pipx`, `cargo`, `go install`, `git clone`, platformun paket yöneticisi, release ikilisi + sağlama toplamı). İndirilmiş betiği icra etme; istisna yalnız §1'in 3. maddesidir.
8. Kimlik bilgisi gerektiren satır (jev-ultrafast: `TYPESAFE_API_KEY`; mcp-gsc: OAuth/servis hesabı; ocr: LLM sağlayıcı) için anahtar kullanıcı tarafından `.env` ya da gizli yöneticisine konur; MCP girdisine yalnız ortam değişkeni adıyla gönderilir. Anahtar yoksa satır "kimlik bilgisi yok — atlandı" olarak raporlanır; değer hiçbir zaman rapora, kural dosyasına ya da depoya yazılmaz.
9. Bir satırda hata olursa kaydet ve sonraki satıra geç; aynı satırı ikinci kez deneme. Hata listesi Aşama 5 raporuna girer.

### Aşama 3a — Chrome seçimi (zorunlu soru)

1. Makinedeki Chrome'ları **çalıştırmadan, yalnız dosya sisteminden** listele ve her adayın ürün adını oku. Bilinen yerler — Windows: `%ProgramFiles%\Google\Chrome\Application\chrome.exe`, `%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe`, `%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe`; makinede başka bir Chrome for Testing klasörü varsa (ör. `chrome-win64\chrome.exe`) kullanıcıya sor. macOS: `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`. Linux: `command -v google-chrome`, `chromium`, `chrome`. Ürün adı: Windows'ta dosyanın sürüm bilgisi (`ProductName`; `--version` çalıştırmak açık örnekliğe devredilir, kullanılmaz), macOS/Linux'ta `<chrome> --version` (doğrulanmalı).
2. Kullanıcıya **tek istemle iki seçim** yaptır, adaylar numaralı: "Ajanların kullanacağı **test Chrome** hangisi?" ve "Dokunulmayacak **kişisel Chrome** hangisi?" (varsayılan: seçilmeyen Program Files Chrome'u). Kullanıcı listede olmayan bir yol verdiyse o yol kullanılır.
3. Seçilen test Chrome'u doğrula: dosya var; ürün adı **"for Testing"** içermiyorsa uyar ve onay al: "Chrome 136 ve üzeri, kendi varsayılan veri dizininde `--remote-debugging-port`'u yok sayar (developer.chrome.com, 17 Mart 2025); bu yüzden profil paylaşımı yalnız Chrome for Testing ile çalışır. Yine de devam edilsin mi?" Onay yoksa dur.
4. Seçim belirsizse ya da kullanıcı yanıtlamıyorsa **dur** ve raporla (§0 onaysız durma kuralı); varsayılan ya da tahmini yol yazma.
5. Seçimi plana ve Aşama 5 raporuna yaz: test Chrome yolu, kişisel Chrome yolu, ürün adı ve sürümü.

### Aşama 3b — Araç sahipliği ve kalıntı temizliği

1. [arac-rolleri.md](01-yuklenecekler/arac-rolleri.md) tablosunu uygula: her rolün tek sahibi olur. Aynı rolde iki MCP girdisi varsa zayıf olan kapatılır; aynı olayda iki hook varsa ikincisi kaldırılır (ZCode eklenti kancaları ve köprünün `--talimat` talimat kancası bu sayıya girmez; talimat kancası kaldırılmaz).
2. Varsayılan açık küme §0 (7)'deki listedir. Görev aracını açma ve kapama: platformun MCP yapılandırmasındaki ilgili bloğu yorumla veya aç, ajanı yeniden başlat.
3. Yapılandırmaya yazmadan önce yedek al; yazımı idempotent yap (aynı anahtarın eski girdisini ez); yazdıktan sonra doğrula.
4. Kalıntı temizliği yalnız §0'daki **silme kuralı** ile: aynı hedefin yedeklerinden en yeni ikisini bırak; `03-denenecekler/` ve `04-alternatifler/` listelerindeki araçların MCP girdilerini, hook'larını ve yapılandırma yedeklerini sil. `.env`, kullanıcı verisi ve çalışma dosyaları silinmez; silinenler listelenir.

### Aşama 3c — Kategori durumu

1. `araclar/kategori.mjs`, `araclar/platform-varsayilanlari.mjs`, `araclar/olcum.mjs`, `araclar/skills-yukle.mjs` ve `01-yuklenecekler/kategoriler.md` dosyalarını `~/.agents/agents-tr/` içine kopyala; `araclar/kategori/SKILL.md` dosyasını kanonik `~/.agents/skills/kategori-yonetimi/` altına kopyala.
2. `node ~/.agents/agents-tr/kategori.mjs varsayilan` çalıştır: yalnız çekirdek (`context7`, `yerel-araclar`) açık; ofis, tarayici, baglam, kod-gorev, video, tersine-muhendislik, seo-geo ve oyun pasif (MCP kapalı). Global etkin beceri kökünde yalnız `kategori-yonetimi` ve `agents-tr-kaynaklar` durur; diğer beceriler `~/.agents/skills-packs/` paketlerindedir (yazilim, tasarim, metin, ofis, guvenlik, sp, oyun, video, tersine-muhendislik, seo-geo, tarayici, ripwire). `node ~/.agents/agents-tr/skills-yukle.mjs yukle <paket>` ile yalnız çalışılan deponun `.agents/skills` dizinine yüklenir. Antigravity'de context-mode kapalı tutulur (context-mode 2.2.4 UNSUPPORTED_HOSTS).
3. Kullanıcı "tarayıcıyı aç" derse `ac tarayici`, "ofis araçlarını aç" derse `ac ofis`, "oyun becerilerini yükle" derse `skills-yukle yukle oyun` çalıştır; MCP durumu `~/.agents/kategori-durum.json` ve platform yapılandırmalarında kalıcıdır. MCP değişikliği için ajan yeniden başlatılır; beceri yüklemesi yeni oturumda okunur. `.agents/` dizinini proje `.gitignore`'ına ekle ya da bilinçli olarak commit et. `disable-model-invocation: true` taşıyan beceriler model listesinde görünmez; kullanıcı komutu olarak çalışır.
4. Kategori komutu yoksa `kategoriler.md` tablosunu oku ve platform yapılandırmasını elle düzenle; elle düzenlemede MCP ve durum dosyasını güncelle; beceri paketlerini `skills-yukle` ile depoya kopyala.

### Aşama 3d — Kapanış denetimi (Antigravity)

1. `araclar/kapanis-denetle.mjs` dosyasını `~/.agents/agents-tr/` içine kopyala.
2. Antigravity global kanca dosyası `~/.gemini/config/hooks.json` (yoksa oluştur, varsa yedekle) içine şu **Stop** girdisini idempotent yaz; aynı betiği gösteren eski girdiyi ez:
   ```json
   {
     "agents-tr-kapanis": {
       "Stop": [
         { "type": "command", "command": "\"<node mutlak yolu>\" \"<kalıcı yol>/kapanis-denetle.mjs\"" }
       ]
     }
   }
   ```
3. Denetçiyi doğrula: `node --check ~/.agents/agents-tr/kapanis-denetle.mjs` çıkış 0; `printf '%s' '{"hookEventName":"Stop","executionNum":0}' | node ~/.agents/agents-tr/kapanis-denetle.mjs` çıktısı `{"decision":"allow"}`.
4. Kanca yalnız **karmaşık kapanışta** (`executionNum` ≥ 10) devreye girer; `continuationActive` true ise durdurulmaz. Uymayan raporu bir kez §2.8 biçimine geri iter; basit yanıtı bölmez.
5. Antigravity dışındaki platformlarda (ZCode, OpenCode, DSH) kapanış denetimi yoktur; bu durum Aşama 5 raporuna "taşıyıcı doğrulanmadı" olarak yazılır.

## 7. Aşama 4 — Kaynak indeksi

1. `kütüphane`, `site` ve `veri` türündeki bağlantıları platformun global referans biçimine yaz.
2. Hedef biçim [platformlar.md](platformlar.md) **Kaynak indeksi hedefi** sütununda tanımlıdır:
   - `agents-tr-kaynaklar` skill'i: `SKILL.md` içinde tür gruplu bağlantı listesi.
   - Kural dizinindeki `agents-tr-kaynaklar.md` dosyası: aynı içerik, düz Markdown.
3. İndeks her çalıştırmada baştan yazılır; eski indeksten kalıntı bırakılmaz.
4. Bağlantı sayısı envanterdeki kaynak satırı sayısıyla eşit olmalıdır; eksik varsa rapora yaz.

## 8. Aşama 5 — Doğrulama ve rapor

Aşağıdaki ölçütleri ölç ve sonucu kullanıcıya düz metin olarak ver:

| Ölçüt | Beklenen |
| --- | --- |
| Global kural dosyası SHA256 | `AGENTS-en.md` ile eşit |
| Çeviri eşitliği | `AGENTS-tr.md` ↔ `AGENTS-en.md` damga, bölüm ve kural numaraları eşit |
| Kural dosyasında eski kalıntı | yok |
| Kurulan skill sayısı | envanterdeki skill satırı − atlanan |
| Güncellenen satır | mevcut sürümden yükseltilen satır sayısı, liste halinde |
| MCP girişleri | envanterdeki MCP satırıyla eşleşir; her `command` mutlak yol, her paket kurulumda çözülen en güncel kararlı sürümlü |
| Kapsam dışı kalıntı | envanterde olmayan MCP girdisi ve yasak hook yok |
| Kaynak indeksi satırı | envanterdeki kaynak satırıyla eşit |
| Yedek dosyası | var ve yolu raporlandı |
| Araç sahipliği | her rolde tek sahip, çakışan yok |
| Tarayıcı | `tarayici.mjs durum` çalışır; port sahibi ayrılan Chrome; kişisel Chrome'a ait kayıt yok; her platformun `chrome-devtools` girdisinde doğru `TARAYICI_AJAN`; köprü portu ajanın aralığında (DSH 9232–9235, ZCode 9236–9239, Antigravity 9240–9243, OpenCode 9244–9247) |
| Trail-Code | `trail status` çalışır; `trail check` çıkış 0; Trail kancası yok |
| Yerel araç köprüsü | `node ~/.agents/agents-tr/yerel/yerel-araclar.mjs --kendini-dene` çıkış 0 ve `araclar` dört aracı listeler; MCP listesinde `yerel-araclar` etkin (4 araç); ayrı `trail` girdisi yok; `node araclar/dogrula.mjs --cevre` girdi yoksa hata verir; ZCode'da aynı komut talimat kancasını bildirir (yoksa hata verir) ve `echo '{}' \| node ~/.agents/agents-tr/yerel/yerel-araclar.mjs --talimat` çıkış 0 ile geçerli JSON verir |
| Kategori durumu | `node ~/.agents/agents-tr/kategori.mjs durum` varsayılanlarla uyumlu; pasif kategoride MCP kapalı; beceri paketleri `skills-yukle` ile depoya yüklenebilir; `dogrula --cevre` kategori kayması bildirmez |
| Kapanış kancası | Antigravity `~/.gemini/config/hooks.json` içinde `kapanis-denetle.mjs` Stop girdisi var; `node --check` çıkış 0; denetçi uyumsuz örnekte `decision: continue`, uyumlu örnekte `allow` verir |
| Yapılandırma denetimi | `node araclar/dogrula.mjs --cevre` hatasız; köprü kopyası hash'i, beceri sayısı/yinelenen ad, anayasa boyutu ve `--agent` kuralı dâhil |
| Canlı MCP | `node araclar/dogrula.mjs --canli --json` çıkış 0; eksik ikili uyarı, çalışan sunucudaki hata çıkış 1 |
| Kalıntı | kapsam dışı MCP girdisi yok; her hedefte en fazla 2 yedek |
| Atlanan / hatalı satır | liste halinde |

Rapor; platform adı, kaynak etiket ve commit SHA, klon zamanı, kurulan `AGENTS-en.md` damgası, kural dosyası yolu, yedek yolu ve saklanan yedek sayısı, kurulan/güncellenen/atlanan/hatalı sayıları, canlı MCP el sıkışma sonuçlarını, her satır için **yöntem kaynağı** (hangi skill ya da hangi doküman, erişim tarihi) ve yeniden çalıştırma komutunu içerir. Rapor hassas veri (token, şifre, kişisel veri) taşımaz.

## 9. Yeniden çalıştırma ve geri alma

- **Yeniden çalıştırma:** protokol baştan uygulanır; her çalıştırma yeni bir yedek açar; her hedefte en yeni iki yedek kalır (bu çalıştırmanınki + bir önceki), daha eskiler silinir.
- **Geri alma:** en yeni yedeği, o da bozuksa bir öncekini hedefin üzerine kopyala; envanterdeki adlarla kurulmuş skill dizinlerini ve MCP girişlerini sil; ZCode'da köprünün `--talimat` kanca girdisini kaldır. Geri alma sonrası Aşama 5 doğrulamasını tekrar çalıştır.

## 10. Güvenlik sınırları

- Protokol hiçbir adımda secret, token veya kişisel veri okumaz, yazar, raporlamaz.
- Üçüncü taraf depolar yalnız resmî paket yöneticisi veya `git clone` ile alınır; indirilen betik doğrudan çalıştırılmaz.
- Kurulum çıktısındaki ham araç logları kullanıcıya aktarılmaz; yalnızca özet rapor verilir.

## 11. Hazır Prompt (kopyala-kullan)

Kullanıcı bu bölümü olduğu gibi kopyalar, `Depo:` satırındaki bağlantıyı gerekirse kendi depo bağlantısıyla değiştirir ve ajana verir.

```text
Aşağıdaki depoyu, KURULUM.md protokolüne göre global olarak kur:

Depo: https://github.com/spgroupenerji/agents-tr
Sürüm: uzak depodaki en yeni vYYYYMMDDHHMM etiketi (ben ayrıca sürüm vermediysem)

Erişim: terminal/git varsa arama motoruna başvurmadan depoyu geçici dizine tam klonla (sparse/partial yok; `git clone --depth 1 --branch <etiket>`; ardından `git -C <dizin> fetch --depth 1 origin "+refs/tags/*:refs/tags/*"` ile tüm etiketleri getir) ve yerel KURULUM.md'yi uygula; yoksa arama motoru kullanmadan https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/llms-full.txt üzerinden protokolü oku.

Sıra:
1) Önkoşulları denetle (Node >= 22.13, Python 3, git, FFmpeg; satırlara göre uv, ayrılmış Chrome).
2) Etkin platformunu belirle. Kullanıcı "tüm kurulu ajanlar için kur" demedikçe yalnız kendi platformunu kur/güncelle; çoklu istendiyse yalnız makinede gerçekten kurulu ve platformlar.md matrisinde olan platformlara kur.
3) PLAN ÇIKAR VE ONAY AL: kurulacak/güncellenecek/atlanacak satırlar, yazılacak/yedeklenecek/silinecek her dosya ve çalıştırılacak komutlar. Kullanıcı açıkça "onaysız kur" demedikçe onaydan önce hiçbir dosyaya yazma, hiçbir süreç başlatma.
4) Onaydan sonra planı uygula; her satırda mevcut durumu tespit et (kurulu ve en güncel kararlı olanı atla, eksiki kur, eskiyi güncelle).

Bağlayıcı sınırlar (atlanamaz):
1) Güncel kararlı sürüm: her araç kurulum anında resmî kaynaktan çözülen en güncel kararlı sürümle kurulur; @latest yüzen ve sürümsüz npx -y / uvx / git+ adresi yok. Telemetri, kullanım istatistiği ve otomatik güncelleme denetimi kapalı. MCP command değerleri mutlak yol.
2) Chrome DevTools MCP: yalnız kullanıcının ayırdığı Chrome (uygulama) kullanılır; kişisel Chrome hiç başlatılmaz, bağlanılmaz, kapatılmaz. Tarayıcıyı yalnız tarayici.mjs başlatır (--user-data-dir olmadan, kendi profili); sarmala.mjs yalnız köprüden --browserUrl ile bağlanır. Varsayılan tek paylaşımlı örnek; ayrı örnek için "ac --ayri --sahib <ajan>". Betikler ~/.agents/agents-tr/tarayici/ içine kopyalanır, depo klonuna bağlanmaz. chrome-devtools görev aracıdır: her platformda kapalı yazılır, tarayıcı görevinde `ac tarayici` ile açılır. Kurulumda Chrome seçimi ZORUNLU SORUDUR (KURULUM.md Aşama 3a): Chrome'ları çalıştırmadan listele, kullanıcıya test Chrome'u ve kişisel Chrome'u seçtir, Chrome for Testing değilse uyar; seçim yoksa dur. Portlar: Chrome 9222–9228, köprüler ajan başına sabit (DSH 9232–9235, ZCode 9236–9239, Antigravity 9240–9243, OpenCode 9244–9247); MCP girdisine o platformun TARAYICI_AJAN kimliği yazılır (dsh / zcode / antigravity / opencode). Her ajan kendi açtığı sayfada çalışır (new_page → pageId → close_page), başka sayfaya dokunmaz.
3) jev-ultrafast Chrome DevTools destek aracıdır: sabit commit ile kurulur, chrome-devtools görevinde kullanılır, yalnız BU_CDP_URL ile denetçinin açtığı örneğe bağlanır, kişisel/gizli veri içeren sayfada kullanılmaz, browser-harness-mcp MCP olarak kaydedilmez.
4) Trail-Code + ripwire: trail build + proje AGENTS.md bölümü; ajan yüzeyi yerel araç köprüsü (MCP girdisi yerel-araclar: ripwire ve trail araçları; ayrı trail mcp girdisi yok; araclar/yerel/ dizini ~/.agents/agents-tr/yerel/ içine kopyalanır). ZCode'da ek: config.json içine hooks.enabled true + hooks.events.SessionStart → yerel-araclar.mjs --talimat (talimat kancası; ZCode araç şemalarını erteler ve MCP instructions'ı iletmez; eklenti kancalarına dokunulmaz). trail init yalnız "--agents agents --no-global --no-mcp --no-hooks --team" (ya da kullanıcı isterse "--just-me") biçimiyle; hook yok, trail blast yok.
5) ripwire: yalnız CLI + beceri; --hook yok; --opencode hedefinde --no-hook-legend-seen; ayrı MCP yok (yüzey: yerel araç köprüsü).
6) context-mode: hook yok (resmî PostToolUse hook'u dahil); yalnız "context-mode server". Sayı/hash/tam liste gerektiren kanıt Bash ile teyit edilir.
7) Otomatik kurucular yalnız tek hedefe yazan bayrakla: beceri kurucusunda kanonik ~/.agents/skills, MCP/eklenti kurucusunda etkin platform; bayrak yoksa elle MCP girdisi.
8) Beceri tek kök: ZCode, DSH, OpenCode, Antigravity ve Qoder ~/.agents/skills okur; WorkBuddy kendi ~/.workbuddy/skills dizinini kanonik köke bağlar; Antigravity kendi dizinini yalnız eklenti becerileri için kullanır, kanonik beceri oraya kopyalanmaz. Global kural dosyasına yalnız AGENTS-en.md birebir.
9) Varsayılan açık yalnız context7 + yerel araç köprüsü (dört araç). Görev anında açılır: tarayici (chrome-devtools), ofis (docling, officecli), baglam (context-mode), kod-gorev (serena), video/tersine-muhendislik/seo-geo/oyun MCP'leri, Craft Anything ve görsel/veri grubu (inkscape, blender, geo-mcp, mcp-gsc); her platformda kapalı yazılır. DSH tam şemada yalnız context7 + yerel-araclar açık yazılır. Beceri paketleri `~/.agents/skills-packs/` altında durur; `skills-yukle.mjs` ile yalnız çalışılan deponun `.agents/skills` dizinine yüklenir. jev-ultrafast chrome-devtools destek görevinde kullanılır. Ad normalleştirmeleri: godot-export-game, vibesec.
10) 03-denenecekler/ ve 04-alternatifler/ kurulum sırasında açılmaz, okunmaz, kurulmaz ve değiştirilmez; yalnız silme eşleşmesi için linkler.md ad listeleri okunur; "doğrulanmalı" satırları kurulmaz.
11) Silme yalnız plana yazılan ve 03-denenecekler/04-alternatifler adlarıyla eşleşen öğelere; envanterde olmayan kullanıcı kayıtları yedek sonrası silinir; .env ve kullanıcı verisine dokunulmaz. Yedek adı <ad>.yedek-<damga>-<pid>, her hedefte en yeni iki yedek.
12) Kategori durumu: kategoriler.md oku; pasif kategoriler (video, tersine-muhendislik, seo-geo, oyun, kod-gorev) becerilerini ~/.agents/skills-packs/<kategori>/ altına kur, MCP girdilerini kapalı yaz; ofis ve çekirdek açık; DSH tam şemada yalnız context7 + yerel-araclar açık; hyperframes/remotion çekirdekte aktif. araclar/kategori.mjs, araclar/platform-varsayilanlari.mjs, araclar/olcum.mjs ve kategoriler.md → ~/.agents/agents-tr/; araclar/kategori/SKILL.md → kanonik kategori-yonetimi; node ~/.agents/agents-tr/kategori.mjs varsayilan çalıştır. Antigravity'de context-mode kapalı tutulur.
13) Harici dizin yok: MCP command/args, köprü ve kategori betikleri ~/.agents/agents-tr, ~/.local/bin, npm global veya uygulama yolunu gösterir; depo klon yolu MCP girdisine yazılmaz; beceri yalnız kanonik ~/.agents/skills veya ~/.agents/skills-packs/<kategori>/ altında durur; proje içine kurulum yapılmaz.
14) Kanıt: kurulum sonrası node araclar/dogrula.mjs --cevre (0 ve uyarısız), node ~/.agents/agents-tr/kategori.mjs durum ve node ~/.agents/agents-tr/yerel/yerel-araclar.mjs --kendini-dene çalıştır; çıktıları rapora koy. --canli çekirdek MCP'leri dener. Klon tam mı: dogrula klon bütünlüğü denetimi eksik dosyada hata verir; kısmi/sparse klon temiz sayılmaz.

Raporu Türkçe ver: tespit edilen platform, kullanılan etiket ve commit, kural dosyası yolu, yedek yolu, kurulan / güncellenen / atlanan / hatalı satır listesi ve her satırın yöntem kaynağı. Rapor secret, token veya kişisel veri içermesin.
```

İstem metni şu davranışları ajana zorunlu kılar: etiketli ve doğrulanmış erişim, plan ve onay, platforma göre esnek kurulum yöntemi, güncel kararlı sürüm, tarayıcı ve kod zekâsı sınırlarına tam uyum, kategori durumu, harici dizin yasağı, yedekleme, kanıt komutları ve raporlama.
