---
description: "Ajan gömme ve kurulum protokolü: depo bağlantısı verildiğinde anayasayı, zorunlu çekirdeği ve 02-opsiyoneller seçimini platformun global ortamına kuran icra adımları ve kopyala-kullan hazır prompt."
version: "v202612171748"
---

# Ajan Gömme ve Kurulum Protokolü

> Bu dosya bir ajana verilen **icra talimatıdır**. Kullanıcı bu deponun bağlantısını verip "buradakileri yükle" dediğinde ajan bu protokolü uygular.
> Anayasa kaynağı: [AGENTS-tr.md](AGENTS-tr.md) (Türkçe) · Global kurulum kaynağı: [AGENTS-en.md](AGENTS-en.md) (birebir İngilizce çeviri) · Envanter: [01-yuklenecekler/envanter.md](01-yuklenecekler/envanter.md) · Opsiyonel envanter: [02-opsiyoneller/envanter.md](02-opsiyoneller/envanter.md) · Platform matrisi: [platformlar.md](platformlar.md) · Hazır komutlar: [README.md § Kurulum komutları](README.md#kurulum-komutları) · Hazır prompt: §11

## 0. Kapsam ve değişmezler

- **Yüklenenler:** `AGENTS-tr.md` anayasasının birebir İngilizce çevirisi olan `AGENTS-en.md` + `01-yuklenecekler/` envanterindeki `Kapsam=çekirdek` araçlar ve beceriler + `02-opsiyoneller/envanter.md` satırlarından kurulum planında üç seçenekle (hepsini kur / hiçbirini kurma / seçimli kur) seçilenler.
- **Bölüm varsayılanı:** Kullanıcı bir `03`–`11` bölüm linkini verip "kur" derse kurulum **proje bazlıdır**; ajan `proje-kur ... --proje .` çalıştırır ve global yapılandırmaya yazmaz. Global kurulum yalnız kullanıcı açıkça "global kur" dediğinde ve yalnız bu protokolün kapsamındaki `01-yuklenecekler/` çekirdeği ile `02-opsiyoneller/` seçimi için yapılır; bölümlerin global kurulum yolu yoktur.
- **Çeviri eşitliği:** `AGENTS-tr.md` Türkçe kaynaktır, `AGENTS-en.md` onun birebir çevirisidir; iki dosya aynı damgayı ve aynı bölüm/kural numaralarını taşır. Global kural dosyasına İngilizce dosyanın içeriği yazılır.
- **Platform kapsamı (yalnız kendi platformu):** Kullanıcı açıkça "bilgisayardaki tüm kurulu ajan/araçlar için kur" gibi bir ifade kullanmadıkça ajan kurulum ve güncellemeyi **yalnızca kendi çalıştığı aktif platform** için yapar; makinedeki diğer platformların kural, beceri veya MCP yapılandırmalarına dokunmaz.
- **Çoklu platformda gerçek kurulum şartı:** Kullanıcı bilgisayardaki tüm kurulu ajan/araçlar için kurulum veya güncelleme isterse ajan önce makinede **gerçekten kurulu olan** platformları doğrular (`platformlar.md` tespit işaretleri + kurulu ikili/komut varlığı) ve **yalnız kurulu olan platformlar** için kurulum yapar. Tarama, platform matrisinde satırı olan platformlarla sınırlıdır; kurulu olmayan ya da matriste olmayan platform için (ör. Claude Code, Cursor) dizin açılmaz, komut çalıştırılmaz.
- **Platforma göre esnek kurulum:** `platformlar.md` tablosu ve envanterdeki platforma özel komutlar başlangıç referansıdır, donmuş reçete değildir. Kodlama araçları güncellendikçe kural yolu, skill konumu, MCP yapılandırması ve kurulum CLI'ları değişebilir; ajan her aracı önce **kendi platformunun güncel kurulum becerisi (`skill`), o yetersiz kalırsa aracın resmî dokümantasyonu** uyarınca platformuna en uygun yöntemle kurar veya günceller.
- **Bağlayıcı depo sınırları (atlanamaz):** Kurulum mekaniği platforma göre esnek olsa da aşağıdaki özelleştirmeler ve sınırlar kesinlikle atlanamaz:
  1. **Güncel kararlı sürüm ve sessiz başlangıç:** Her `npm`/`uv`/`pip` kurulumu, kurulum anında resmî kayıt defterinden çözülen en güncel kararlı sürümle yapılır; çözülen sürüm komuta yazılır ve rapora kaydedilir. Yüzen `@latest`, sürümsüz `npx -y <paket>`, sürümsüz `uvx <paket>` ve sürümsüz `git+https://…` kullanılmaz. Envanter satırındaki sürüm son doğrulanan referanstır; satır kurulan sürümle güncellenir. Bilinen sorun notu olan satır, sorundan etkilenmeyen en güncel sürümü alır. Telemetri, kullanım istatistiği ve otomatik güncelleme denetimi her araçta varsayılan olarak kapatılır (aracın kendi bayrağı ya da ortam değişkeniyle; kapatma yolu resmî dokümandan çözülür, bilinmiyorsa kayda `doğrulanmalı` yazılır).
  2. **Chrome DevTools MCP (ana tarayıcı yapısı):**
     - Ajanlar yalnız kullanıcının onlara **ayırdığı Chrome'u** (`uygulama`) kullanır. Kullanıcının kişisel Chrome'u hiçbir zaman başlatılmaz, bağlanılmaz, kapatılmaz.
     - Denetçi (`araclar/tarayici/tarayici.mjs`) `uygulama`'yı `--remote-debugging-port` ile ve `--user-data-dir` **olmadan** başlatır; böylece ayrılan Chrome kendi profilini kullanır, ek profil açılmaz. `sarmala.mjs` tarayıcı başlatmaz: chrome-devtools-mcp'ye gecikmeli köprü üzerinden `--browserUrl` ile bağlanır (başlatma modu asla kullanılmaz; o mod tarayıcının kendi profilini kullanmaz). Tarayıcı ilk araç çağrısında tembel başlatılır ve tüm platformlarda **sürekli aktif** yazılır.
     - Koruma: port sahibi `uygulama` değilse bağlanma reddedilir; `kapat` yalnız denetçinin **başlattığı** ve yürütülebilir yolu doğrulanan sürece uygulanır, kullanıcının elle açtığı (benimsenen) örnek hiçbir zaman kapatılmaz; süreç adıyla öldürme, `--autoConnect` ve `--channel` yasaktır. `tarayici.json` içinde `yasakUygulama` (kişisel Chrome yolu) verilmişse o dosyaya eşleşen işleme asla dokunulmaz. Port haritası IPv6 dinleyicileri de görür ve sağlık yoklaması `127.0.0.1` ile `::1` üzerinden yapılır: Chrome, `127.0.0.1` doluyken `[::1]`'e düşer ve yine benimsenir. İki ajan aynı anda ilk örneği açmak isterse kayıt dosyası kilidi tek açılışı garanti eder.
     - Eşzamanlılık: varsayılan **tek paylaşımlı örnek** — tüm ajanlar kullanıcının ayırdığı Chrome'un **tek örneğini, kendi profiliyle** paylaşır (kullanıcının o Chrome'daki girişleri ajanlar tarafından kullanılır; izole profil açılmaz). Sayfa sahipliği: her ajan ilk tarayıcı çağrısında `new_page` ile kendi sekmesini açar, yalnız dönen `pageId` ile çalışır ve iş bitince yalnız o sayfayı `close_page` ile kapatır; `list_pages`'te görünen başka sayfalara (kullanıcının ya da başka ajanın) dokunulmaz. chrome-devtools-mcp'nin sayfa kimliği yönlendirmesi (`--pageIdRouting`, varsayılan açık) bunu mümkün kılar; `arkaPlanSekmeleri` (varsayılan doğru) ajan sekmelerini arka planda açar, kullanıcının işini bölmez. Ayrı örnek gerektiğinde `tarayici.mjs ac --ayri --sahib <ajan>` (ajan başına sabit profil + kendi portu). `ac --sahib <kimlik>` ile alınan örnek, başka kiracılar varken `kapat --pid <N> --sahib <kimlik>` ile kapatılmaz; yalnız kira bırakılır.
     - Port şeması: ayrılan Chrome `chromePortlari` (varsayılan **9222–9228**) aralığını kullanır; köprüler bu aralığa asla girmez. Köprü portları ajan başına sabittir (`kopruBaslangiclari`, her ajan 4 ardışık port): **DSH 9232–9235, ZCode 9236–9239, Antigravity 9240–9243, OpenCode 9244–9247, VS Code 9264–9267, Qoder 9268–9271, CodeBuddy 9272–9275, Cline 9276–9279, Codex 9280–9283, Gemini 9284–9287**; kimliksiz ya da taşan oturumlar `genelKopruPortlari` (varsayılan 9248–9260). Ajan kimliği platform MCP girdisine `env.TARAYICI_AJAN` (`dsh` | `zcode` | `antigravity` | `opencode` | `vscode` | `qoder` | `codebuddy` | `cline` | `codex` | `gemini`) olarak yazılır; değerler [platformlar.md](platformlar.md) normalizasyon tablosundadır. `~/.agents/tarayici.json` içeriği Aşama 3a'da seçilir; betikler `~/.agents/agents-tr/tarayici/` içine kopyalanır; MCP girdisi hiçbir zaman depo klonunu göstermez. Windows'da `tarayici.ps1`, macOS/Linux'ta `tarayici.sh` ya da doğrudan `node tarayici.mjs` kullanılır.
  3. **Trail-Code:** yalnız `trail build` + ajan yüzeyi yerel araç köprüsü (MCP girdisi `yerel-araclar`: `trail` aracı) + proje `AGENTS.md` bölümü kurulur; ayrı `trail mcp` girdisi kurulmaz (tek yüzey). `trail init` yalnız `--agents agents --no-global --no-mcp --no-hooks --team` ile çalıştırılır (yalnız sana kalsın istenirse `--team` yerine `--just-me`). Açık ajan kimliği verilmelidir: seçim "yerine geçer" ve `--yes` tek başına makinede algılanan her ajanı bağlar. Hook kurulmaz; `trail blast` kullanılmaz (etki alanı ve test seçimi ripwire'ındır). Kök `AGENTS.md` bulunmayan ya da yasaklanan depoda (ör. bu depo) `trail init` çalıştırılmaz.
  4. **ripwire:** yalnız CLI + beceri kurulur; `ripwire-quality-bar` ve `ripwire-change-check` doğrudan kanonik `~/.agents/skills/` altına alınır; `--hook` kullanılmaz; `--opencode` hedefi kullanılırsa `--no-hook-legend-seen` eklenir. Ajan yüzeyi yerel araç köprüsü (`ripwire` aracı); ayrı MCP sunucusu kurulmaz.
  5. **context-mode:** resmî hook'ları desteklenen platformlarda `context-mode setup --agents <etkin ajan>` ile kurulur (ZCode pilotu: `server.mjs`, `timeoutMs: 600000`, `features.mcp: true`, mevcut SessionStart köprü kancası korunur, `hooks.events` altında SessionStart/UserPromptSubmit/PreToolUse/PostToolUse, `hook.mjs` mutlak Node yoluyla; plugin becerileri `ctx-doctor`, `ctx-stats`, `ctx-upgrade` platform beceri dizinine yazılır; Node ≥24.15). Desteklenmeyen platformlarda (Antigravity, DSH, Qoder, WorkBuddy, Cline) hook kurulmaz; yalnızca `context-mode server` alt komutuyla çalışır. Antigravity'de `--agent gemini` kimliğiyle yazılır (`--agent antigravity` desteklenmez); DSH, Qoder, WorkBuddy ve Cline gibi tanınmayan ajanlarda `cwd` üzerinden proje çözümlemesi için `--agent codex` ödünç değeri verilir (aksi hâlde `context-mode@2.2.14` `NO_PROJECT` hatası döndürür; WorkBuddy/Cline ödünç değeri 2026-12-12 canlı probuyla doğrulandı (`--agent codex` ctx_execute ok, `--agent`sız project-source hatası)). Code Mode'da uzun araç çıktıları özetle değiştirilebilir: sayı, hash ve tam liste gerektiren kanıt Bash ile teyit edilir.
  6. **Araç sahipliği ve sürekli aktif küme:** her rolde tek sahip olur ([arac-rolleri.md](01-yuklenecekler/arac-rolleri.md)). `01-yuklenecekler/` çekirdek MCP sunucuları (`context7`, `yerel-araclar`, `serena`, `context-mode`, `chrome-devtools`) kurulu her platformda, Windows'ta ayrıca `fastsh` (MCP-only; kural ve PreToolUse kancası kurulmaz) **sürekli aktif** olarak yazılır (`enabled: true` / `disabled: false` / DSH'de yorumsuz; hangi alanın hangi platformda geçerli olduğu [platformlar.md](platformlar.md) normalizasyon tablosundadır). Normalizasyon tablosundaki değerler resmî doküman ve 2026-12-12 canlı probuyla doğruludur; WorkBuddy masaüstünde MCP dosyası yazılmaz (yalnız UI bağlayıcısı; vendor dokümanı dosya yolu tanımlamaz). Opsiyonel MCP sunucuları (`docling`, `officecli`) `02-opsiyoneller/envanter.md` satırlarından üç seçenekle seçilirse kurulur ve seçildiklerinde çekirdeklerle aynı kuralla global ve sürekli etkin yazılır; seçilmeyen satır hiç kurulmaz. Yerel araç köprüsü (`yerel-araclar`) üç araçtan oluşur: `yerel_durum`, `ripwire`, `trail`. CLI araçları global kurulur, 0 bağlam taşır. `01-yuklenecekler/` çekirdek becerileri ve `02-opsiyoneller/` satırlarından seçilen beceriler kanonik `~/.agents/skills/` altına doğrudan kurulur. **Tetikleyici taşıyıcısı:** araç açıklamaları şemayı erteleyen platformda karar anında görünmez; ZCode ayrıca MCP `instructions` alanını modele iletmez (2026-12-02 oturum ölçümü). Bu yüzden yerel araç köprüsünün talimatı ZCode'da `SessionStart` kancasıyla taşınır (Aşama 3); Antigravity ve OpenCode'da eşdeğer taşıyıcı doğrulanmadı, oralarda kanca kurulmaz ve bu durum rapora yazılır.
  7. **Ad normalleştirmeleri:** `godot-export-game` (mevcut Blender `godot-export` ezilmez) ve `vibesec` korunur.
  8. **Otomatik kurucular sınırlı:** bir kurulum komutu algıladığı tüm ajanlara yazıyorsa yalnız tek hedefe yazan bayrakla çalıştırılır: beceri kurucusunda hedef kanonik `~/.agents/skills`, MCP/eklenti kurucusunda etkin platformdur. Böyle bir bayrak yoksa komut çalıştırılmaz, eşdeğer elle adım uygulanır (`ctx7 setup` yerine elle MCP girdisi); `fastsh install` indirilen ikiliden yalnız `--only <platform>` ile çalıştırılır.
  9. **MCP komut yolu mutlak:** her MCP girdisinin `command` değeri kurulum sırasında `command -v` / `Get-Command` ile çözülüp mutlak yola yazılır; gerekirse girdiye `env.PATH` eklenir. Grafik arayüzden başlayan ajanlar kabuk PATH'ini görmez.
  10. **Beceri tek kök:** ZCode, DSH, OpenCode, Antigravity, Qoder ve Codex global `~/.agents/skills` kökünü okur (Antigravity 2026-12-03 dil sunucusu günlüğü, Qoder `user-agents` kaynağı + uyumluluk belgesi; diğerleri belgelenmiş). `01-yuklenecekler/` becerileri yalnız buraya kurulur; `~/.gemini/config/skills` yalnız Antigravity eklenti becerileri içindir. WorkBuddy bu kökü okumaz: kendi `~/.workbuddy/skills` dizini (proje: `.workbuddy/skills`) kanonik köke **dizin bağlantısıyla** bağlanır (tarayıcısı symlink izler), gerçek kopya yalnız eklenti/pazar becerisinde olur. Platform dizinlerindeki kanonik kopya ve gereksiz bağlantılar kaldırılır; eklenti becerileri korunur. Çalıştırılabilir biçimi (MCP/CLI) olan araç skill olarak kurulmaz.
  11. **Global kural dosyası:** yalnız `AGENTS-en.md` içeriği yedek alınarak sıfırdan ve birebir yazılır; ikinci kural katmanı eklenmez.
  12. **Global kurulum ve güncelleme dışı dizinler:**
      - `03`–`11` proje dizinleri: kullanıcı içindir; depoyu kurarken veya güncellerken ajan bu dizinlerin **içeriğini okumaz ve kurmaz**; yalnız paylaşılan altyapıyı (`araclar/proje-kur/` içindeki `PROJE-KURULUM.md`, `katalog.json`, `paketler/` ve `sablonlar/`) önce hedefi silip `~/.agents/agents-tr/proje-kur/` altına bayt kopyası olarak alır; bölüm `README.md`/`linkler.md` dosyaları bu kopyaya girmez, bölüm kurulumunda kullanıcı linki ham bağlantıdan okunur. kullanıcı bir bölümün linkini yapıştırıp açıkça istediğinde ajan o bölümün `README.md`/`linkler.md` dosyalarını ham bağlantıdan okur, katalog kayıtlarını önce `proje-kur` ile, yalnız pakette olan veya katalog kaydının kapsamadığı becerileri sonra `skills-yukle yukle <paket>` ile (paket bütünü; kurulmuş beceriler atlanır) kurar; `katalog.json` dışlananlar listesindeki satırları gerekçesiyle atlar ve kullanıcıya bildirir; üç kaynağın (katalog, paket, dışlananlar) hiçbirinde olmayan satırı sınıflandırılmamış sayıp kurulumu durdurur; global yapılandırmaya yazılmaz.
      - `12-denenecekler/`, `13-alternatifler/` ve `14-dokumantasyon/`: kullanıcı incelemesi ve referans içindir; kurulmaz, değiştirilmez ve kurulum/güncelleme sırasında ajan tarafından açılmaz. Yalnız kullanıcı silme istediğinde eşleşme için `linkler.md` ad listeleri okunur, `README.md` dosyaları açılmaz. Envanterde `doğrulanmalı` satırları kurulmaz.
  13. **Opsiyonel paketler:** `02-opsiyoneller/envanter.md` satırları plan aşamasında kullanıcıya **tek soruyla üç seçenekle** sunulur: **hepsini kur**, **hiçbirini kurma**, **seçimli kur** (numarayla ya da adla belirtilenler). Hepsini kur seçilirse tüm satırlar, seçimli kurda yalnız seçilenler kurulur; hiçbirini kurma ya da seçim yoksa hiçbiri kurulmaz ve rapora `atlandı (opsiyonel)` yazılır. Seçilen satır çekirdek satırla aynı kuralla global kurulur (MCP/CLI/beceri satırı sürekli etkin; kütüphane satırı genel npm paketi olarak kurulur ve doğrulanır). Bu satırların sürümü, yöntemi ve doğrulaması çekirdekle aynıdır; projeye kurulmazlar. Obsidian becerileri ve ajan hafızası bu kümede değildir; `03-obsidian/` proje grubudur.
- **Kullanıcı bloğu istisnası:** Global kural dosyasına kullanıcının açıkça eklediği köprü/otomasyon bloğu (ör. obsidian-sp köprüsü) varsa silinmez; `AGENTS-en.md` metni korunur ve blok farkı rapora yazılır.
- **Plan → onay → uygula:** Kurulum üç adımlıdır. (1) **Plan:** tespit edilen platform, kurulacak/güncellenecek/atlanacak satırlar, yazılacak/yedeklenecek/silinecek her dosya ve çalıştırılacak komutlar listelenir. (2) **Onay:** kullanıcı açıkça "onaysız kur" demedikçe plan görmeden hiçbir dosyaya yazılmaz, hiçbir süreç başlatılmaz. (3) **Uygulama:** plan olduğu gibi uygulanır; sapma gerekiyorsa durulur ve raporlanır. Yalnız şu durumlarda onay beklemeden durulur: aktif platform belirsiz, yedek alınamıyor, Chrome seçimi belirsiz.
- **Silme ve temizlik kuralı:** Hiçbir kayıt kendiliğinden silinmez. Aşama 5'te `dogrula --cevre --json` çıktısındaki `temizlik.adaylar` listesi platform, ad, durum ve nedenle sunulur; kullanıcı **tümünü kaldır / hepsi dursun / numarayla seç** seçeneklerinden birini açıkça seçmedikçe silme yapılmaz, seçim yoksa hiçbiri silinmez. Şu sınıflar aday listesine yazılmaz ve silinmez: platformun kendi yerleşik araç/eklenti/kancaları, eklenti veya pazar kaynaklı kayıtlar, kullanıcının açıkça eklediği kayıtlar, `.env`, kullanıcı verisi ve çalışma dosyaları. Onaylı silme yalnız `12-denenecekler/` ve `13-alternatifler/` bağlantı listelerindeki araçlar, eski kategori yönetimi kalıntıları ve kullanıcının seçtiği envanter dışı MCP/beceri kayıtları için yapılır; her hedefin en yeni iki yedeği saklanır. Eşleşme gerekirse yalnız `linkler.md` ad listeleri okunur; normal kurulum/güncellemede `03`–`11`, `12`, `13` ve `14` dizinleri açılmaz.
- **Depo salt kaynaktır:** kurulum sırasında depo dosyaları değiştirilmez; değişiklik depoda yapılıp kurulum yenilenir.
- **İdempotent:** protokol kaç kez çalıştırılırsa çalıştırılsın aynı sonuç üretilir; yedek adı `<ad>.yedek-<damga>-<pid>` biçimindedir; her hedefte en yeni iki yedek saklanır.
- **Varsayım yasağı:** platform, yol, sürüm, komut veya davranış konusunda şüphe varsa ya da bir adım hata verirse, önce aracın kendi kurulum skill'i, yetmezse aracın resmî dokümanının yalnız ilgili bölümü okunur; kurulum için web araması yapılmaz. Doğrulanamıyorsa adım atlanır ve rapora yazılır. Tahminle ilerlenmez.
- **İşletim sistemi:** Önce host işletim sistemi belirlenir (`$env:OS` ya da GUI uygulamasından); araç kabuğunun (`uname -s`) verdiği OS ile host farklıysa (sandbox terminali) yollar host OS'e çözülür, sandbox `$HOME`'una yazılmaz. [platformlar.md](platformlar.md) yolları bu OS'e göre çözülür; `command -v`/`Get-Command` yoksa çözüm uydurulmaz, durulur. `Kapsam=çekirdek-windows` satırları yalnız Windows 10/11'de kurulur; diğer işletim sistemlerinde `atlandı (işletim sistemi)` olarak raporlanır.
- **Dil:** rapor ve kurulum günlüğü Türkçe yazılır.
- **Bilgi kaynağı:** kurulumda sıra aracın kendi kurulum skill'i → resmî dokümandır. Platform dokümanı için [platformlar.md](platformlar.md) içindeki Context7 kimlikleri ve `llms.txt` uçları kullanılır. Aracın resmî dokümanı yalnız gerektiğinde tek bölüm için açılır, taranmaz.

## 1. Aşama −1 — Önkoşul denetimi

1. Aşağıdaki tabloyu ölç; sonucu plana yaz. Zorunlu bir gereksinim eksikse dur ve raporla; satıra özel bir gereksinim eksikse yalnız o satırı atla.

| Gereksinim | En az | Nasıl bulunur | Kim gerektirir |
| --- | --- | --- | --- |
| Node.js | 22.13 (context-mode hook'ları için 24.15) | `node --version` | depo araçları, npm ile kurulan her araç |
| git | güncel bir sürüm | `git --version` | kaynak edinme |
| uv | güncel bir sürüm | `uv --version` | envanterdeki `uv tool install` / `uvx` satırları |
| Python 3 | 3.10 | `python3 --version`; Windows `py --version` | Python bağımlı satırlar |
| Ajan için ayrılmış Chrome (test Chrome) | kullanıcı tarafından ayrılmış kurulum; profil paylaşımı için Chrome for Testing | Aşama 3a'da seçilen `uygulama` yolunun varlığı | Chrome DevTools MCP |

2. Satıra özel önkoşul gerekirse yalnız ilgili opsiyonel envanter satırı seçildiğinde denetlenir; seçilmeyen satırın bağımlılığı kurulmaz.
3. Platform başına doğrulanmış kurulum komutları: [01-yuklenecekler/bagimliliklar.md](01-yuklenecekler/bagimliliklar.md). Eksik paketin kurulumu platformun paket yöneticisiyle yapılır (macOS `brew install`, Debian/Ubuntu `apt install`, Fedora `dnf install`, Windows `winget install`). Paket yönetiminde bulunmayan resmî yükleyiciler (uv, Chrome for Testing) yalnız kullanıcı onayıyla çalıştırılır.

## 2. Aşama 0 — Platform tespiti ve plan

1. **Varsayılan kapsam (yalnız kendi platformu):** Kullanıcı bilgisayardaki tüm kurulu ajan/araçlar için kurulum istemediyse ajan önce kendi çalıştığı **aktif platformu** belirler (oturum/ortam değişkenleri `DSH_*`, `CODEX_HOME` vb. ya da kendi çalışma bağlamı) ve yalnız o platform için devam eder. **Aktiflik işareti** (hangi platform içinde çalışıyorsun) ile **kurulum işareti** (makinede ne kurulu) ayrı tutulur: bir yapılandırma dizininin varlığı tek başına o platformun kurulu ya da etkin olduğu anlamına gelmez. Aktif platform belirlenemezse kullanıcıya tek soru sorulur; cevap yoksa dur ve raporla.
2. **Çoklu platform kapsamı (yalnız açıkça istendiğinde):** Kullanıcı tüm ajan/araçlar için kurulum belirttiyse ajan kullanıcı ana dizinindeki platform dizinlerini (`.dsh`, `.zcode`, `.gemini`, `.config/opencode`, `.qoder`, `.workbuddy`, `.codebuddy`, `.codex`, `.cline`, `.copilot`, `.agents`) ve kurulu komut/ikilileri (`Get-Command` / `command -v`) tarayıp **gerçekten kurulu olan** platformları çıkarır; kurulu olmayanları atlar ve raporda "kurulu değil — atlandı" olarak bildirir.
3. Platform matrisindeki hücre "doğrulanmalı" ise önce platformun kendi kurulum becerisini (`skill`), yetmezse ilgili resmî dokümanını oku ve yolu teyit et. Teyit edilemezse o platformu atla veya dur ve raporla.
4. **Plan çıkar:** envanterdeki her satır için mevcut durumu tespit et (kurulu mu; resmî kaynaktan bakılan en güncel kararlı sürümden eski mi) ve satırı `kur` / `güncelle` / `atla` olarak işaretle; mevcut kurulumu `durum`/`plan` ve `dogrula --cevre` ile denetleyip eski sürüm, eksik beceri ve artık adaylarını plana yaz; `Kapsam=çekirdek-windows` satırını Windows dışında `atla (işletim sistemi)` işaretle. `02-opsiyoneller/envanter.md` satırlarını ayrı liste halinde göster ve tek soruyla üç seçenek sun: **hepsini kur**, **hiçbirini kurma**, **seçimli kur** (numarayla ya da adla seçilenler). Hepsini kur seçilirse tüm satırlar `kur`, seçimli kurda yalnız seçilenler `kur`, diğerleri `atla (opsiyonel)` olur; hiçbirini kurma ya da seçim yoksa hiçbiri kurulmaz. Yazılacak, yedeklenecek ve silinecek her dosyayı ve çalıştırılacak her komutu listele. Plan kullanıcıya gösterilir; onay gelmeden sonraki aşamalara geçilmez.

## 3. Aşama 0.5 — Kaynak edinme (fail-closed)

1. Terminal/Git erişimi varsa benzersiz geçici dizin aç (`mktemp -d` veya `$env:TEMP\agents-tr-<GUID>`). Kullanıcı sürüm verdiyse o `vYYYYMMDDHHMM` etiketi, vermediyse uzak depodaki en yeni etiket kullanılır; hareketli `main` dalı kurulum kaynağı olarak kullanılmaz: `git ls-remote --tags <depo>` ile etiketler listelenir, `git clone --depth 1 --branch <damga> <depo> <dizin>` ile klonlanır, ardından `git -C <dizin> fetch --depth 1 origin "+refs/tags/*:refs/tags/*"` ile tüm yayın etiketleri alınır (sığ klon yalnız seçilen etiketi getirir; 3. adımdaki doğrulama her belgenin kendi etiketini arar).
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

1. [01-yuklenecekler/envanter.md](01-yuklenecekler/envanter.md) dosyasını oku. `Kapsam=çekirdek` satırları ve Windows'ta `Kapsam=çekirdek-windows` satırları zorunludur. `02-opsiyoneller/envanter.md` dosyasındaki satırlardan yalnız plan aşamasında üç seçenekle seçilenleri kur; seçilmeyenleri `atlandı (opsiyonel)` olarak raporla ve hiçbir yapılandırmaya yazma.
2. Plan'daki sırayla uygula. Envanterdeki platforma özgü komutlar (`Claude Code:`, `Codex:`, `--ai <etkin ajan>` vb.) yalnız o platform Aşama 0'da seçili hedefse çalıştırılır.
3. Her satırı türüne göre **kur veya güncelle**:
   - `skill`: benzersiz geçici dizine klonla (`git clone --depth 1`), kaynak commit'i not edin, `SKILL.md` ve eşlik eden dosyaları kanonik `~/.agents/skills/<ad>/` altına **dizini tamamıyla değiştirerek** kopyala (eski dosya kalması yok); geçici dizini hata olsa da sil. WorkBuddy varsa `~/.workbuddy/skills/<ad>` dizin bağlantısını güncelle. Envanter satırı tam klon + dizin bağlantısı gibi özel kurulum tanımlıyorsa satırdaki yöntem uygulanır.
   - `MCP`: platformun MCP yapılandırma dosyasına `{command, args}` girişini **etkin** olarak ekle (`enabled: true` / `disabled: false` / DSH'de yorumsuz); aynı adlı eski girişi ez. `command` mutlak yoldur; paket sürümü kurulum anında resmî kaynaktan çözülen en güncel kararlı sürümdür; envanter satırındaki sürüm yalnız son doğrulanan kayıttır, pin değildir. fastsh girdisi `{command: <mutlak yol>, args: [mcp]}`; OpenCode'ta `protocol: legacy` yazılır. DSH 0.3.0-rc.2 ve sonrasında ağır sunucu girdilerine (`chrome-devtools`, `serena`, `docling`) `toolLoading: on-demand` yazılır; 0.1.x bu alanı tanımaz. `context-mode` satırında desteklenen platformda (ZCode pilotu) MCP girdisi yerine `context-mode setup --agents <etkin ajan>` uygulanır; mevcut SessionStart köprü kancası korunur, plugin becerileri platform beceri dizinine yazılır.
   - `CLI`: envanterdeki **yöntemi** uygula; sürümü ve tam komutu kurulum anında resmî kaynaktan çöz (satırdaki komut tarihli doğrulanmış örnektir, bağlayıcı değildir), ardından `command -v` (Unix) veya `Get-Command` (Windows) ile doğrula.
   - `kütüphane`: satırın `Yöntem` değeri `npm-global` ise paket adını ve en güncel kararlı sürümü resmî npm kaydından çözerek `npm i -g <paket>@<sürüm>` ile kur, `npm ls -g --depth=0 <paket>` ile doğrula. `site`, `veri` ya da `Yöntem=library` satırları: kurulum yok; Aşama 4'e bırak.
4. **Chrome DevTools MCP satırı** için önce aşağıdaki **Aşama 3a** uygulanır: Chrome seçimi zorunlu sorudur; seçim yoksa satır kurulmaz ve bu duruma rapora yazılır. Seçim `~/.agents/tarayici.json` içine yazılır (yazım öncesi yedek): (1) ajan için ayrılan Chrome (`uygulama`, mutlak yol), (2) kişisel Chrome yolu (`yasakUygulama`), (3) port alanları `chromePortlari`, `kopruBaslangiclari`, `genelKopruPortlari` ve `arkaPlanSekmeleri` (kullanıcı değiştirmek istemedikçe varsayılan), (4) isteğe bağlı `chromeDevtoolsYolu`: kurulu `chrome-devtools-mcp` paketinin giriş dosyası (`npm root -g` ile bulunur). Depodaki `araclar/tarayici/` dizininin tamamı `~/.agents/agents-tr/tarayici/` içine kopyalanır; MCP girdisi `{command: <node mutlak yolu>, args: [<kalıcı yol>/sarmala.mjs], env: {TARAYICI_AJAN: <etkin platformun kimliği>}}` olur (DSH `dsh`, ZCode `zcode`, Antigravity `antigravity`, OpenCode `opencode`). Örnek: [araclar/tarayici/tarayici.ornek.json](araclar/tarayici/tarayici.ornek.json).
5. **Trail-Code satırı** için bkz. §0 (3). Learnings kapsamı aynı `trail init` komutunda seçilir: `--team` (`.trail/` commit'lenir; ekip ve tüm makineler taşır) ya da `--just-me` (git görmez, learnings `~/.trail` içinde kalır). Kullanıcı seçmezse `--team` uygulanır. **Yerel araç köprüsü:** `araclar/yerel/` dizininin tamamı `~/.agents/agents-tr/yerel/` içine kopyalanır; platformun MCP yapılandırmasına `yerel-araclar` girdisi `{command: <node mutlak yolu>, args: [<kalıcı yol>/yerel-araclar.mjs]}` olarak eklenir; ayrı `trail` MCP girdisi varsa kaldırılır (tek yüzey). Zaman aşımı: ZCode'da `timeoutMs: 240000`, Antigravity'de `timeoutSeconds: 300`, OpenCode'da `timeout: 240000`, DSH'de `toolCallTimeoutMs: 240000` (köprü ve Serena; ZCode varsayılanı 30.000 ms, ripwire taraması ve trail build sınırı aşabilir). **Serena (tüm platformlar):** MCP girdisi `start-mcp-server --context <platform> --project-from-cwd --agent-interface tools` olur; tools modu 21 kendini açıklayan araç verir (`find_symbol`, `find_referencing_symbols`, `rename_symbol`). OpenCode'ta bu girdiye ayrıca `protocol: legacy` yazılır (2.x auto yoklaması klasik el sıkışmayı düşürebilir; 2026-12-12 canlı kanıt; 1.x alanı yok sayar). **ZCode talimat kancası:** ZCode araç şemalarını erteler (bağlamda yalnız adlar) ve MCP `instructions`'ı modele iletmez; talimat yalnız `SessionStart` kancasıyla ulaşır. `~/.zcode/cli/config.json` içine (yazım öncesi yedek) `hooks.enabled: true` ve `hooks.events.SessionStart` altına `{matcher: "startup|clear|compact", hooks: [{type: "process", command: <node mutlak yolu>, args: [<kalıcı yol>/yerel-araclar.mjs, "--talimat"], timeoutMs: 5000}]}` yazılır; aynı betiği gösteren eski kanca ezilir, eklenti kancalarına dokunulmaz. Talimatın tek kaynağı köprüdür (`TALIMAT`); metin kopyalanmaz, kural dosyasına yazılmaz.
6. Envanterde kurulum alanı `doğrulanmalı` olan satırı **kurma**; rapora "atlandı" olarak yaz.
7. Yalnızca resmî dağıtım yöntemini kullan (`npm`, `uv`, `pipx`, `cargo`, `go install`, `git clone`, platformun paket yöneticisi, release ikilisi + sağlama toplamı). İndirilmiş betiği icra etme; istisna yalnız §1'in 3. maddesidir.
8. Kimlik bilgisi gerektiren satır için anahtar kullanıcı tarafından `.env` ya da gizli yöneticisine konur; MCP girdisine yalnız ortam değişkeni adıyla gönderilir. Anahtar yoksa satır "kimlik bilgisi yok — atlandı" olarak raporlanır; değer hiçbir zaman rapora, kural dosyasına ya da depoya yazılmaz.
9. Bir satırda hata olursa kaydet ve sonraki satıra geç; aynı satırı ikinci kez deneme. Hata listesi Aşama 5 raporuna girer.

### Aşama 3a — Chrome seçimi (zorunlu soru)

1. Makinedeki Chrome'ları **çalıştırmadan, yalnız dosya sisteminden** listele ve her adayın ürün adını oku. Bilinen yerler — Windows: `%ProgramFiles%\Google\Chrome\Application\chrome.exe`, `%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe`, `%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe`; makinede başka bir Chrome for Testing klasörü varsa (ör. `chrome-win64\chrome.exe`) kullanıcıya sor. macOS: `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`. Linux: `command -v google-chrome`, `chromium`, `chrome`. Ürün adı: Windows'ta dosyanın sürüm bilgisi (`ProductName`; `--version` çalıştırmak açık örnekliğe devredilir, kullanılmaz), macOS/Linux'ta `<chrome> --version` (doğrulanmalı).
2. Kullanıcıya **tek istemle iki seçim** yaptır, adaylar numaralı: "Ajanların kullanacağı **test Chrome** hangisi?" ve "Dokunulmayacak **kişisel Chrome** hangisi?" (varsayılan: seçilmeyen Program Files Chrome'u). Kullanıcı listede olmayan bir yol verdiyse o yol kullanılır.
3. Seçilen test Chrome'u doğrula: dosya var; ürün adı **"for Testing"** içermiyorsa uyar ve onay al: "Chrome 136 ve üzeri, kendi varsayılan veri dizininde `--remote-debugging-port`'u yok sayar (developer.chrome.com, 17 Mart 2025); bu yüzden profil paylaşımı yalnız Chrome for Testing ile çalışır. Yine de devam edilsin mi?" Onay yoksa dur.
4. Seçim belirsizse ya da kullanıcı yanıtlamıyorsa **dur** ve raporla (§0 onaysız durma kuralı); varsayılan ya da tahmini yol yazma.
5. Seçimi plana ve Aşama 5 raporuna yaz: test Chrome yolu, kişisel Chrome yolu, ürün adı ve sürümü.

### Aşama 3b — Araç sahipliği ve kalıntı temizliği

1. [arac-rolleri.md](01-yuklenecekler/arac-rolleri.md) tablosunu uygula: her rolün tek sahibi olur. Aynı rolde iki MCP girdisi varsa zayıf olan kaldırılır; aynı olayda iki hook varsa ikincisi kaldırılır (ZCode eklenti kancaları ve köprünün `--talimat` talimat kancası bu sayıya girmez; talimat kancası kaldırılmaz).
2. `01-yuklenecekler/` kataloğundaki çekirdek MCP sunucuları ve `02-opsiyoneller/envanter.md` satırlarından seçilen opsiyonel MCP sunucuları kurulu platformlarda **sürekli aktif** olarak yazılır (`enabled: true` / `disabled: false` / DSH'de yorumsuz); seçilmeyen opsiyonel sunucu yapılandırmaya hiç yazılmaz. Sürekli aktif, sunucunun bağlı/etkin olmasıdır; platform yerel ertelemeyi destekliyorsa araç şemaları çağrı anında yüklenir, araç pasife alınmaz ([platformlar.md](platformlar.md)).
3. `araclar/olcum.mjs`, `araclar/skills-yukle.mjs` ve `araclar/proje-kur.mjs` dosyalarını `~/.agents/agents-tr/` içine kopyala. `araclar/proje-kur/` içindeki `PROJE-KURULUM.md`, `katalog.json`, `paketler/` ve `sablonlar/` dizinlerini önce hedefi silip `~/.agents/agents-tr/proje-kur/` altına bayt kopyası olarak al (katalog içeriği okunmaz, araç kurulmaz). Aynı aşamada `~/.agents/agents-tr/surum.txt` dosyasına kurulan çözülmüş etiketi (`<damga>`) yaz; ortak altyapı güncelliği bu dosyayla denetlenir.
4. Yapılandırmaya yazmadan önce yedek al; yazımı idempotent yap (aynı anahtarın eski girdisini ez); yazdıktan sonra doğrula.
5. Temizlik adaylarını **silme**; Aşama 5'te `dogrula --cevre` listesinden çıkar ve kullanıcı kararına sun. Yalnız kullanıcı "tümünü kaldır" der ya da seçtiği adları açıkça söylerse §0 silme kuralıyla uygula; "hepsi dursun" derse hiçbirini silme. `03`–`11` proje dizinleri kendi kendine taranmaz.

### Aşama 3c — Kapanış denetimi (Antigravity)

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
4. Kanca yalnız **karmaşık kapanışta** (`executionNum` ≥ 10) devreye girer; `continuationActive` true ise durdurulmaz. Uymayan raporu en fazla iki kez §2.8 biçimine geri iter; basit yanıtı bölmez.
5. Antigravity dışındaki platformlarda (ZCode, OpenCode, DSH) kapanış denetimi yoktur; bu durum Aşama 5 raporuna "taşıyıcı doğrulanmadı" olarak yazılır.

## 7. Aşama 4 — Kaynak indeksi

`01-yuklenecekler/` envanterinde `site` veya `veri` türü yoktur; `02-opsiyoneller/envanter.md` içindeki `kütüphane` satırı (`poline`) seçilirse `npm-global` yöntemiyle Aşama 3'te kurulur. Bu aşamada 01 için yazılacak kaynak satırı ve üretilecek kaynak indeksi yoktur; `03`–`11` proje dizinleri talep bazlıdır ve kendi başına kurulur (`araclar/proje-kur/`).

## 8. Aşama 5 — Doğrulama ve rapor

Aşağıdaki ölçütleri ölç ve sonucu kullanıcıya düz metin olarak ver:

**Hibrit kapanış (tek tur):** Makine durumunun otomatik kısmını `node araclar/dogrula.mjs --cevre --json` çıktısından al; bu çıktının kapsamadığı kural dosyası SHA256, yedek sayısı, Trail/tarayıcı canlı durumu ve kurulu araç sürümlerini aşağıdaki tablonun komutlarıyla ayrıca doğrula; aynı taramayı tekrarlama. Araçla görülemeyen dört şeyi kendin denetle: (1) plan/onay eşleşmesi, (2) istenen kapsam dışında dosya değişikliği, (3) secret/kişisel veri sızıntısı, (4) temizlik kararı. Kırmızı varsa düzelt ya da "karar bekleyen" olarak raporla; ikinci tur açma.

| Ölçüt | Beklenen |
| --- | --- |
| Global kural dosyası SHA256 | `AGENTS-en.md` ile eşit (kullanıcının açıkça eklediği köprü/otomasyon bloğu farkı raporlanır; kural metni korunur) |
| Çeviri eşitliği | `AGENTS-tr.md` ↔ `AGENTS-en.md` damga, bölüm ve kural numaraları eşit |
| Kural dosyasında eski kalıntı | yok |
| Kurulan skill sayısı | çekirdek + seçilen opsiyonel skill satırı − atlanan; hepsi `~/.agents/skills/` altında aktif |
| Ortak altyapı sürümü | `~/.agents/agents-tr/surum.txt` kurulan etiketle eşit; `proje-kur.mjs`, `skills-yukle.mjs` ve `proje-kur/katalog.json` kopyaları güncel |
| Kurulan kütüphane/paket | seçilen `Yöntem=npm-global` kütüphane satırı genel npm'e kurulu (`npm ls -g --depth=0 <paket>`); seçilmeyen kütüphane satırı kurulu değil |
| Güncellenen satır | mevcut sürümden yükseltilen satır sayısı, liste halinde |
| MCP girişleri | `01-yuklenecekler/` kapsamındaki çekirdek MCP satırları ve `02-opsiyoneller/envanter.md` satırlarından seçilenlerle eşleşir ve hepsi etkin; seçilmeyen opsiyonel için giriş yok; her `command` mutlak yol, her paket kurulumda çözülen en güncel kararlı sürümlü; kapsam dışı MCP yalnız temizlik adayı olarak listeli |
| Opsiyonel satırlar | yalnız seçilenler kurulu; seçilmeyenler için MCP girdisi, beceri, CLI, kütüphane/paket ve bağımlılık yok; hepsi raporda listeli |
| Kapsam dışı kalıntı | `temizlik.adaylar` listelenir, kendiliğinden silinmez; yasak hook yok |
| Korunan kayıt | platform/eklenti/kullanıcı kaynaklılar aday listesinde yok, dokunulmadı |
| Temizlik kararı | kullanıcıya "tümünü kaldır / hepsi dursun / numarayla seç" sunuldu; seçim yoksa hiçbiri silinmedi |
| Yedek dosyası | var ve yolu raporlandı |
| Araç sahipliği | her rolde tek sahip, çakışan yok |
| Tarayıcı | `tarayici.mjs durum` çalışır; port sahibi ayrılan Chrome; kişisel Chrome'a ait kayıt yok; her platformun `chrome-devtools` girdisinde doğru `TARAYICI_AJAN`; köprü portu ajanın aralığında (DSH 9232–9235, ZCode 9236–9239, Antigravity 9240–9243, OpenCode 9244–9247, VS Code 9264–9267, Qoder 9268–9271, CodeBuddy 9272–9275, Cline 9276–9279, Codex 9280–9283, Gemini 9284–9287) |
| Trail-Code | `trail status` çalışır; `trail check` çıkış 0; Trail kancası yok |
| Yerel araç köprüsü | `node ~/.agents/agents-tr/yerel/yerel-araclar.mjs --kendini-dene` çıkış 0 ve `araclar` üç aracı (`yerel_durum`, `ripwire`, `trail`) listeler; MCP listesinde `yerel-araclar` etkin; ayrı `trail` girdisi yok; ZCode'da `timeoutMs` ≥ 240000, Antigravity'de `timeoutSeconds` ≥ 300, OpenCode'da `timeout` ≥ 240000 ve yerel girdilerde `protocol: legacy`, DSH'de `toolCallTimeoutMs` ≥ 240000 ve tüm platformlarda `serena --agent-interface tools`; `node araclar/dogrula.mjs --cevre` girdi yoksa hata verir; ZCode'da aynı komut talimat kancasını bildirir |
| Hazırlık kanıtı | `yerel_durum.hazirlik` dokunulan araçlar için `var/yok/kismi/proje-yok/canli-dogrulanmadi` ve `canliDogrulanmadi` listesi verir; canlı MCP/LSP el sıkışması ayrıca `dogrula --canli` ile doğrulanır; `yok` satırında 4.8 uygulanır |
| Proje beceri yükleyicisi | `node ~/.agents/agents-tr/skills-yukle.mjs liste` yalnız `03`–`11` proje dizinlerindeki paketleri listeler (`obsidian` dâhil) |
| Kapanış kancası | Antigravity `~/.gemini/config/hooks.json` içinde `kapanis-denetle.mjs` Stop girdisi var; `node --check` çıkış 0; denetçi uyumsuz örnekte `decision: continue`, uyumlu örnekte `allow` verir |
| Yapılandırma denetimi | `node araclar/dogrula.mjs --cevre` hatasız; köprü kopyası hash'i, beceri sayısı/yinelenen ad/kırık bağlantı adayları, anayasa boyutu ve `--agent` kuralı dâhil; MCP `args` değerleri rapora yazılmaz |
| Canlı MCP | `node araclar/dogrula.mjs --canli --json` çıkış 0; eksik ikili uyarı, çalışan sunucudaki hata çıkış 1 |
| Kalıntı | onaylanmış temizlik dışında silme yok; her hedefte en fazla 2 yedek |
| Atlanan / hatalı satır | liste halinde |

Rapor; platform adı, kaynak etiket ve commit SHA, klon zamanı, kurulan `AGENTS-en.md` damgası, kural dosyası yolu, yedek yolu ve saklanan yedek sayısı, kurulan/güncellenen/atlanan/hatalı sayıları, canlı MCP el sıkışma sonuçlarını, her satır için **yöntem kaynağı** (hangi skill ya da hangi doküman, erişim tarihi) ve yeniden çalıştırma komutunu içerir. Sonunda **Temizlik** bloğu yer alır: adaylar (platform, ad, durum, neden), korunanlar ve kullanıcı kararı; karar yoksa "soruldu, seçim bekleniyor" yazılır. Rapor hassas veri (token, şifre, kişisel veri) taşımaz.

## 9. Yeniden çalıştırma ve geri alma

- **Yeniden çalıştırma:** protokol baştan uygulanır; her çalıştırma yeni bir yedek açar; her hedefte en yeni iki yedek kalır (bu çalıştırmanınki + bir önceki), daha eskiler silinir.
- **Geri alma:** en yeni yedeği, o da bozuksa bir öncekini hedefin üzerine kopyala; envanterdeki adlarla kurulmuş skill dizinlerini ve MCP girişlerini sil; ZCode'da köprünün `--talimat` kanca girdisini ve `context-mode setup` ile kurulan context-mode kancalarını kaldır. Geri alma sonrası Aşama 5 doğrulamasını tekrar çalıştır.

## 10. Güvenlik sınırları

- Protokol hiçbir adımda secret, token veya kişisel veri okumaz, yazar, raporlamaz.
- Üçüncü taraf depolar yalnız resmî paket yöneticisi veya `git clone` ile alınır; indirilen betik doğrudan çalıştırılmaz.
- Kurulum çıktısındaki ham araç logları kullanıcıya aktarılmaz; yalnızca özet rapor verilir.

## 11. Hazır Prompt (kopyala-kullan)

Kullanıcı bu bölümü olduğu gibi kopyalar, `Depo:` satırındaki bağlantıyı gerekirse kendi depo bağlantısıyla değiştirir ve ajana verir.

```text
Aşağıdaki depoyu KURULUM.md protokolüne göre global kur:

Depo: https://github.com/spgroupenerji/agents-tr
Sürüm: uzak depodaki en yeni vYYYYMMDDHHMM etiketi (ben ayrıca vermediysem)

Erişim: terminal/git varsa arama motoruna başvurmadan depoyu geçici dizine etiketli sığ klonla (`git clone --depth 1 --branch <damga> <depo> <dizin>`; sparse/partial yok) ve klondaki KURULUM.md'yi uygula; yoksa https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/llms-full.txt üzerinden oku.

Kapsam: yalnız 01-yuklenecekler çekirdeği ve 02-opsiyoneller seçimi (hepsini kur / hiçbirini kurma / seçimli kur). 03-11, 12, 13 ve 14 dizinlerini okuma, kurma ve global yapılandırmaya ekleme.

Akış: önkoşul -> mevcut kurulumu ve sürümleri denetle (eski sürüm/beceri/CLI/eklenti varsa güncelleme planına yaz) -> etkin platform -> plan ve onay -> uygula -> dogrula --cevre + yerel-araclar --kendini-dene. Plan onaylanmadan hiçbir dosyaya yazma.

Temizlik: envanter dışı MCP/beceri adaylarını ve kırık bağlantıları finalde listele ve "tümünü kaldır / hepsi dursun / numarayla seç" diye sor; kendiliğinden silme.

Bağlayıcı sınırlar: KURULUM.md §0'daki güncel kararlı sürüm, kapalı telemetri, Chrome, Trail-Code/ripwire, context-mode, beceri tek kök ve harici dizin yasağı kuralları ile §10'daki güvenlik sınırları aynen uygulanır.

Raporu Türkçe ver: platform, etiket/commit, kural dosyası, yedek, kurulan/güncellenen/atlanan/hatalı satırlar; secret ve kişisel veri yok.
```

İstem metni şu davranışları ajana zorunlu kılar: etiketli ve doğrulanmış erişim, plan ve onay, `02-opsiyoneller/` paketlerinin tek soruyla üç seçenekle seçimi (hepsini kur / hiçbirini kurma / seçimli kur; seçilmeyen hiç kurulmaz), platforma göre esnek kurulum yöntemi, güncel kararlı sürüm, tarayıcı ve kod zekâsı sınırlarına tam uyum, sürekli aktif kurulum, harici dizin yasağı, yedekleme, kanıt komutları, temizlik adaylarını sorma ve raporlama.
