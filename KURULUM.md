---
description: "Ajan gömme ve kurulum protokolü: depo bağlantısı verildiğinde anayasayı ve zorunlu araçları platformun global ortamına kuran icra adımları ve kopyala-kullan hazır prompt."
version: "v202611271636"
---

# Ajan Gömme ve Kurulum Protokolü

> Bu dosya bir ajana verilen **icra talimatıdır**. Kullanıcı bu deponun bağlantısını verip "buradakileri yükle" dediğinde ajan bu protokolü uygular.
> Anayasa kaynağı: [AGENTS-tr.md](AGENTS-tr.md) (Türkçe) · Global kurulum kaynağı: [AGENTS-en.md](AGENTS-en.md) (birebir İngilizce çeviri) · Envanter: [01-yuklenecekler/envanter.md](01-yuklenecekler/envanter.md) · Platform matrisi: [platformlar.md](platformlar.md) · Hazır prompt: §9

## 0. Kapsam ve değişmezler

- **Yüklenenler:** `AGENTS-tr.md` anayasasının birebir İngilizce çevirisi olan `AGENTS-en.md` + `01-yuklenecekler/` envanterindeki araçlar.
- **Çeviri eşitliği:** `AGENTS-tr.md` Türkçe kaynaktır, `AGENTS-en.md` onun birebir çevirisidir; iki dosya aynı damgayı ve aynı bölüm/kural numaralarını taşır. Global kural dosyasına İngilizce dosyanın içeriği yazılır.
- **Platform kapsamı (yalnız kendi platformu):** Kullanıcı açıkça "bilgisayardaki tüm kurulu ajan/araçlar için kur" gibi bir ifade kullanmadıkça ajan kurulum ve güncellemeyi **yalnızca kendi çalıştığı aktif platform** için yapar; makinedeki diğer platformların kural, beceri veya MCP yapılandırmalarına dokunmaz.
- **Çoklu platformda gerçek kurulum şartı:** Kullanıcı bilgisayardaki tüm kurulu ajan/araçlar için kurulum veya güncelleme isterse ajan önce makinede **gerçekten kurulu olan** platformları doğrular (`platformlar.md` tespit işaretleri + kurulu ikili/komut/uzantı varlığı) ve **yalnız kurulu olan platformlar** için kurulum yapar. Bilgisayarda kurulu olmayan bir platform (ör. Claude Code kurulu değilken `.claude/` dizini açmak veya Claude eklenti/marketplace komutlarını çalıştırmak) için kesinlikle kurulum yapılmaz; envanterdeki platforma özgü komutlar (`Claude Code:`, `Codex:`, `--ai claude` vb.) yalnız o platform aktif hedef veya makinede kuruluysa çalıştırılır.
- **Platforma göre esnek kurulum:** `platformlar.md` tablosu ve envanterdeki platforma özel komutlar başlangıç referansıdır, donmuş reçete değildir. Kodlama araçları güncellendikçe kural yolu, skill konumu, MCP yapılandırması ve kurulum CLI'ları değişebilir; ajan her aracı önce **kendi platformunun güncel kurulum becerisi (`skill`), o yetersiz kalırsa resmî dokümantasyonu ([02-dokumantasyon/linkler.md](02-dokumantasyon/linkler.md))** uyarınca platformuna en uygun yöntemle kurar veya günceller.
- **Bağlayıcı depo sınırları (atlanamaz):** Kurulum mekaniği platforma göre esnek olsa da aşağıdaki özelleştirmeler ve sınırlar kesinlikle atlanamaz:
  1. `Chrome DevTools MCP`: çıplak yapılandırma yazılmaz; kullanıcıya uygulama, profil modu (`izole`/`harici`/`mevcut`) ve port sorulup `~/.agents/tarayici.json` tek tarayıcı config'ine yazılır ve [araclar/tarayici/sarmala.mjs](araclar/tarayici/sarmala.mjs) ince sarmalayıcısı ile bağlanır. `sarmala.mjs` oturum başlangıcında tarayıcı açmaz; `chrome-devtools-mcp`'ye `--executablePath` + `--isolated`/`--userDataDir` (veya `mevcut` modunda `--browserUrl`) geçirerek tarayıcıyı yalnızca ilk araç çağrısında tembel başlatır ve kapanışta temiz kapatır. Bu nedenle `chrome-devtools` **tüm platformlarda varsayılan açık** (`enabled: true` / `disabled: false` / yorumsuz) tutulur; isteğe bağlı `slim: true` ile 3 araca indirilebilir.
  2. `jev-ultrafast` (`chrome-devtools` destekleyici güç): `uv tool install --with-executables-from browser-harness git+https://github.com/browser-use/jev-ultrafast` ile hem `jev` hem `browser-harness` kurulur (opsiyonel `browser-harness-mcp` kurulmaz). Çalıştırılırken kişisel Chrome profiline asla bağlanmaz; `tarayici.ps1 -Komut ac` / `tarayici.mjs ac` (veya `mevcut` modda `tarayici.json` portu) üzerinden alınan `BU_CDP_URL=http://127.0.0.1:<port>` ile izin verilen tarayıcıya bağlanır ve iş bitince açılan PID `kapat` ile kapatılır.
  3. `context-mode`: hook olarak kurulmaz; yalnızca talep anında `context-mode server` alt komutuyla çalışır.
  4. `trace-mcp`: `stdio` ile talep üzerine çalışır; `serve-http` arka plan daemon'ı kapalı tutulur (tek sürekli daemon `claude-mem` worker'ıdır).
  5. `ripwire`: yalnız CLI + beceri kurulur; opsiyonel MCP sunucusu kurulmaz.
  6. Araç sahipliği ve görev araçları ([arac-rolleri.md](01-yuklenecekler/arac-rolleri.md)): her rolde tek sahip olur; `chrome-devtools` varsayılan açıktır, `rea`, `blender`, `mcp-gsc`, `geo-mcp` varsayılan kapalı tutulur, sürekli açık araç yüzeyi `180` ve altında kalır.
  7. Ad normalleştirmeleri: `godot-export-game` (mevcut Blender `godot-export` ezilmez) ve `vibesec` korunur.
  8. Global kural dosyasına yalnız `AGENTS-en.md` içeriği yedek alınarak sıfırdan ve birebir yazılır; ikinci kural katmanı eklenmez.
  9. `03-denenecekler/` ve `04-alternatifler/` okunmaz, değiştirilmez, kurulmaz; envanterde `doğrulanmalı` satırları kurulmaz.
- **`03-denenecekler/` ve `04-alternatifler/` kapsam dışıdır:** okunmaz, değiştirilmez, yüklenmez. `03-denenecekler/` kullanıcının manuel havuzudur; kullanıcı denediği aracı kendisi `01-yuklenecekler/` dizinine taşır ve o an zorunlu yüklenenlere girer.
- **Depo salt kaynaktır:** kurulum sırasında depo dosyaları değiştirilmez; değişiklik depoda yapılıp kurulum yenilenir.
- **Tam otomatik:** onay sorulmaz. Yalnızca aktif platform tespiti belirsizse, yedek alınamıyorsa, Chrome DevTools tarayıcı seçimi gerekiyorsa veya geri dönüşü zor bir çakışma varsa durulur ve raporlanır.
- **İdempotent:** protokol kaç kez çalıştırılırsa çalıştırılsın aynı sonuç üretilir; yedek adı damga ve PID taşır; her hedefte en yeni iki yedek saklanır.
- **Varsayım yasağı:** platform, yol, sürüm, komut veya davranış konusunda şüphe varsa ya da bir adım hata verirse, önce aracın kendi kurulum skill'i, yetmezse [02-dokumantasyon/linkler.md](02-dokumantasyon/linkler.md) üzerindeki ana dokümanın yalnız ilgili bölümü okunur; kurulum için web araması yapılmaz. Doğrulanamıyorsa adım atlanır ve rapora yazılır. Tahminle ilerlenmez.
- **İşletim sistemi:** Önce OS belirlenir (`uname -s` veya `$env:OS`); [platformlar.md](platformlar.md) yolları bu OS'e göre çözülür (Unix eşlemesi bölümü).
- **Dil:** rapor ve kurulum günlüğü Türkçe yazılır.
- **Bilgi kaynağı:** kurulumda sıra aracın kendi kurulum skill'i → resmî dokümandır. Repodaki ana doküman bağlantısı yalnız doküman bilinmiyorsa tek bölüm için açılır, taranmaz.

## 1. Aşama 0 — Platform tespiti

1. **Varsayılan kapsam (yalnız kendi platformu):** Kullanıcı bilgisayardaki tüm kurulu ajan/araçlar için kurulum istemediyse ajan önce kendi çalıştığı **aktif platformu** (oturum/ortam değişkenleri `DSH_*`, `CODEX_HOME` vb. veya kendi çalışma bağlamı ve [platformlar.md](platformlar.md) **Tespit işareti** sütunu ile) belirler ve yalnız o platform için devam eder. Aktif platform belirlenemezse kullanıcıya tek soru sorar; cevap yoksa dur ve raporla.
2. **Çoklu platform kapsamı (yalnız açıkça istendiğinde):** Kullanıcı tüm ajan/araçlar için kurulum belirttiyse ajan kullanıcı ana dizinindeki platform dizinlerini (`.dsh`, `.zcode`, `.claude`, `.codex`, `.gemini`, `.agents`, `.cursor`, `.config/opencode`, `.qoder`, `.cline`) ve kurulu komut/ikilileri (`Get-Command` / `command -v`) tarayıp **gerçekten kurulu olan** platformları çıkarır; kurulu olmayan platformları (ör. Claude Code kurulu değilken Claude) kesinlikle atlar ve Aşama 5 raporunda "kurulu değil — atlandı" olarak bildirir.
3. Platform matrisindeki hücre "doğrulanmalı" ise önce platformun kendi kurulum becerisini (`skill`), yetmezse ilgili resmî dokümanını ([02-dokumantasyon/linkler.md](02-dokumantasyon/linkler.md)) oku ve yolu teyit et. Teyit edilemezse o platformu atla veya dur ve raporla.

## 1.5 Aşama 0.5 — Kaynak edinme (fail-closed)

1. Terminal/Git erişimi varsa benzersiz geçici dizin aç (`mktemp -d` veya `$env:TEMP\agents-tr-<GUID>`), depoyu klonla ve tag'leri çek: `git clone <depo> <dizin>` + `git -C <dizin> fetch --tags --prune`.
2. Doğrula: `git remote get-url origin` kullanıcının verdiği URL ile eşit; `git rev-parse HEAD` = `git ls-remote origin refs/heads/main`; `git status --porcelain` boş.
3. `node araclar/dogrula.mjs` çalıştır; çıkış kodu 0 değilse dur.
4. Terminal erişimi yoksa veya GitHub `/blob/` alt sayfaları arama indeksine girmediği için okunamıyorsa arama motoru kullanma; doğrudan `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/llms-full.txt` (veya `llms.txt` içindeki ham dosya URL'leri / `https://spgroupenerji.github.io/agents-tr/llms-full.txt`) üzerinden belgeleri çek.
5. Herhangi bir doğrulama adımı hata verirse kuruluma devam etme; yedeği geri yükle, dur ve raporla.
6. Yerel kurulumda tek kaynak bu temiz klondur; çalışma ağacındaki yerel kopya kullanılmaz.

## 2. Aşama 1 — Yedekleme

1. Hedef global kural dosyası varsa aynı dizine `<ad>.yedek-<damga>-<pid>` olarak kopyala. Damga: `vYYYYMMDDHHMM`, Türkiye saati (UTC+3), çalıştırma anında tek üretim.
2. Yedek alınamazsa kuruluma devam etme; nedeni raporla.
3. Yedek yolu ve saklanan yedek sayısı Aşama 5 raporuna yazılır.
4. Saklama: aynı hedefte en yeni iki yedek kalır — bu çalıştırmanın açtığı yedek ve ondan bir önceki. Adaylar yalnız aynı dizindeki `<ad>.yedek-*` dosyalarıdır; hedef dosyanın kendisi ve desen dışı dosyalar dokunulmaz. Sıralama dosya yazma zamanına (UTC) göre azalan, eşitlikte ada göre; en yeni ikisinin dışındakiler silinir ve silinenler adlarıyla raporlanır. Silme başarısızsa dur ve raporla.

## 3. Aşama 2 — Anayasayı (İngilizce çeviriyi) sıfırdan yaz

1. `AGENTS-en.md` içeriğini oku (Türkçe `AGENTS-tr.md`'nin birebir İngilizce çevirisi).
2. Hedef global kural dosyasını **tamamen yeniden yaz**: eski içerikten hiçbir satır kalmaz; ekleme, çıkarma veya uyarlama yapılmaz, birebir kopyadır; kaynak `AGENTS-en.md` dosyasıdır. Makineye özel ekleme, ikinci kural katmanı ve not satırı yazılmaz.
3. Doğrula: `AGENTS-en.md` ile hedef için SHA256 eşit (`Get-FileHash -Algorithm SHA256` / `shasum -a 256` / `sha256sum`); satır sayısı eşit; hedef dosyada eski sürümden kalan işaret yok.
4. Doğrulama başarısızsa yedeği geri yükle, dur ve raporla.

Kural dosyası yolu platforma göre değişir; [platformlar.md](platformlar.md) **Global kural dosyası** sütunundaki yolu kullan.

## 4. Aşama 3 — Yetenek kurulumu

1. [01-yuklenecekler/envanter.md](01-yuklenecekler/envanter.md) dosyasını oku.
2. Her satır için önce **mevcut durumu tespit et**: araç kurulu mu ve sürümü envanterdeki doğrulama ölçütüyle uyumlu mu? Kurulu ve güncel satırı **atla**; kurulu ama eski satırı resmî yöntemle **güncelle**; hiç kurulu olmayan ya da eksik kalan satırı **kur**. Envanterdeki platforma özgü komutlar (`Claude Code:`, `Codex:`, `--ai claude` vb.) yalnız o platform Aşama 0'da seçili hedefse çalıştırılır; kurulu olmayan platformlar için çalıştırılmaz. Tespit edilen durum Aşama 5 raporuna yazılır.
3. Her satırı türüne göre **kur veya güncelle**:
   - `skill`: benzersiz geçici dizine klonla (`git clone --depth 1`), `SKILL.md` ve eşlik eden dosyaları platformun skill dizinine `<ad>/` altına kopyala, geçici dizini hata olsa da sil.
   - `MCP`: platformun MCP yapılandırma dosyasına `{command, args}` girişi ekle; aynı adlı eski girişi ez. Chrome DevTools MCP satırında kullanıcıya sormadan yapılandırma yazma: (1) kullanılacak uygulama — `uygulama` yolu —, (2) profil modu (`izole`, `harici` veya `mevcut`) ve (3) remote debugging portu (varsayılan 9222) sorulur; cevap `~/.agents/tarayici.json` dosyasına yazılır. MCP girişi tüm platformlarda **varsayılan açık** olarak `araclar/tarayici/sarmala.mjs` betiğine bağlanır; `sarmala.mjs` oturum başında tarayıcı açmaz, `chrome-devtools-mcp`'ye `--executablePath` + `--isolated`/`--userDataDir` (veya `mevcut`ta `--browserUrl`) geçirerek yalnızca ilk araç çağrısında tembel başlatır (isteğe bağlı `slim: true`). `jev-ultrafast` gibi destekleyici araçlar için izole CDP portu gerektiğinde Windows'ta `araclar/tarayici/tarayici.ps1`, macOS/Linux'ta `araclar/tarayici/tarayici.sh` (`ac`, `kapat`, `durum`) kullanılır; alan dışı PID reddedilir.
   - `CLI`: envanterdeki kurulum komutunu çalıştır, ardından `command -v` (Unix) veya `Get-Command` (Windows) ile doğrula. `jev-ultrafast` kurulurken `--with-executables-from browser-harness` ile hem `jev` hem `browser-harness` kurulur ve her çağrıda `BU_CDP_URL=http://127.0.0.1:<port>` ile izin verilen tarayıcıya bağlanır; kişisel Chrome profili kullanılmaz.
   - `kütüphane`, `site`, `veri`: kurulum yok; Aşama 4'e bırak.
4. Envanterde kurulum alanı `doğrulanmalı` olan satırı **kurma**; rapora "atlandı" olarak yaz.
5. Yalnızca resmî dağıtım yöntemini kullan (`npm`, `pipx`, `cargo`, `go install`, `git clone`). Doğrudan indirilmiş betiği icra etme.
6. Bir satırda hata olursa kaydet ve sonraki satıra geç; aynı satırı ikinci kez deneme. Hata listesi Aşama 5 raporuna girer.

### Aşama 3b — Araç sahipliği, hafıza ve kalıntı temizliği

1. [arac-rolleri.md](01-yuklenecekler/arac-rolleri.md) tablosunu uygula: her rolün tek sahibi olur. Aynı rolde iki MCP girdisi varsa zayıf olanı kapat; aynı olayda iki hook varsa ikinciyi kaldır.
2. Kurulum sırası: çekirdek (`claude-mem`, `trace-mcp`, `serena`, `context7`, `context-mode`, `ripwire`) ve `chrome-devtools` her zaman açık; `blender`, `mcp-gsc`, `geo-mcp` ve `rea` yalnız görev anında açılır. `jev-ultrafast` (`jev` + `browser-harness`) `chrome-devtools` için destekleyici eylem gücü olarak CLI üzerinden yalnız `BU_CDP_URL` ile çalıştırılır (`browser-harness-mcp` kurulmaz).
3. Yapılandırmaya yazmadan önce yedek al; yazımı idempotent yap (aynı anahtarın eski girdisini ez); yazdıktan sonra doğrula.
4. Görev aracını açma ve kapama: platformun MCP yapılandırmasındaki ilgili bloğu yorumla veya aç, ajanı yeniden başlat. REA 229 araç taşır ve varsayılan olarak kapalıdır.
5. Hafıza: epizodik gözlem claude-mem'de, kod bağlı karar repo içindeki `docs/kararlar/` kaydında tutulur; saklama kuralları [hafiza-politikasi.md](01-yuklenecekler/hafiza-politikasi.md). Kurulum sonrası `node araclar/hafiza-bakim.mjs` raporunu al.
6. Kalıntı temizliği: aynı hedefin yedeklerinden en yeni ikisini bırak (bu çalıştırmanın yedeği + bir önceki); eski araçların MCP girdilerini, hook'larını ve yapılandırma yedeklerini sil. `.env`, kullanıcı verisi ve çalışma dosyaları silinmez; silinenler listelenir.

## 5. Aşama 4 — Kaynak indeksi

1. `kütüphane`, `site` ve `veri` türündeki bağlantıları platformun global referans biçimine yaz.
2. Hedef biçim [platformlar.md](platformlar.md) **Kaynak indeksi hedefi** sütununda tanımlıdır:
   - `agents-tr-kaynaklar` skill'i: `SKILL.md` içinde tür gruplu bağlantı listesi.
   - Kural dizinindeki `agents-tr-kaynaklar.md` dosyası: aynı içerik, düz Markdown.
3. İndeks her çalıştırmada baştan yazılır; eski indeksten kalıntı bırakılmaz.
4. Bağlantı sayısı envanterdeki kaynak satırı sayısıyla eşit olmalıdır; eksik varsa rapora yaz.

## 6. Aşama 5 — Doğrulama ve rapor

Aşağıdakileri ölç ve sonucu kullanıcıya düz metin olarak ver:

| Ölçüt | Beklenen |
| --- | --- |
| Global kural dosyası SHA256 | `AGENTS-en.md` ile eşit |
| Çeviri eşitliği | `AGENTS-tr.md` ↔ `AGENTS-en.md` damga, bölüm ve kural numaraları eşit |
| Kural dosyasında eski kalıntı | yok |
| Kurulan skill sayısı | envanterdeki skill satırı − atlanan |
| Güncellenen satır | mevcut sürümden yükseltilen satır sayısı, liste halinde |
| MCP girişleri | envanterdeki MCP satırıyla eşleşir |
| Kaynak indeksi satırı | envanterdeki kaynak satırıyla eşit |
| Yedek dosyası | var ve yolu raporlandı |
| Araç sahipliği | her rolde tek MCP, çakışan yok |
| Araç yüzeyi | sürekli yük hedefi 180 araç ve altı |
| Hafıza raporu | `hafiza-bakim.mjs` çalıştı ve sayılar raporlandı |
| Karar denetimi | `karar.mjs denetle` 0 hata |
| Araç config'i | kurulumda yazılan config yolu ve değerleri rapora girer |
| Kalıntı | eski MCP girdisi yok; her hedefte en fazla 2 yedek |
| Atlanan / hatalı satır | liste halinde |

Rapor; platform adı, kaynak commit SHA ve klon zamanı, kurulan `AGENTS-en.md` damgası, kural dosyası yolu, yedek yolu ve saklanan yedek sayısı, kurulan/atlanan/hatalı sayıları ve yeniden çalıştırma komutunu içerir. Rapor hassas veri (token, şifre, kişisel veri) taşımaz.

## 7. Yeniden çalıştırma ve geri alma

- **Yeniden çalıştırma:** protokol baştan uygulanır; her çalıştırma yeni bir yedek açar; her hedefte en yeni iki yedek kalır (bu çalıştırmanınki + bir önceki), daha eskiler silinir.
- **Geri alma:** en yeni yedeği, o da bozuksa bir öncekini hedefin üzerine kopyala; envanterdeki adlarla kurulmuş skill dizinlerini ve MCP girişlerini sil. Geri alma sonrası Aşama 5 doğrulamasını tekrar çalıştır.

## 8. Güvenlik sınırları

- Protokol hiçbir adımda secret, token veya kişisel veri okumaz, yazmaz, raporlamaz.
- Üçüncü taraf depolar yalnız resmî paket yöneticisi veya `git clone` ile alınır; indirilen betik doğrudan çalıştırılmaz.
- Kurulum çıktısındaki ham araç logları kullanıcıya aktarılmaz; yalnızca özet rapor verilir.

## 9. Hazır Prompt (kopyala-kullan)

Kullanıcı bu bölümü olduğu gibi kopyalar, `Depo:` satırındaki bağlantıyı kendi depo bağlantısıyla değiştirir ve ajana verir. Başka düzenleme gerekmez; istem hem erişim engelini aşmayı, hem platforma özgü esnek kurulumu, hem de bağlayıcı depo sınırlarını ajana zorunlu kılar.

```text
Aşağıdaki depoyu, KURULUM.md protokolüne göre global olarak kur:

Depo: https://github.com/spgroupenerji/agents-tr

Erişim ve kurulum kuralları:
- Kaynak erişimi: terminal/git erişimin varsa arama aracına başvurmadan depoyu geçici dizine klonla; yoksa arama motoru kullanmadan doğrudan https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/llms-full.txt (veya llms.txt içindeki ham dosya URL'leri) üzerinden belgeleri oku.
- Platforma göre esnek kur: kullanıcı açıkça "bilgisayardaki tüm kurulu ajan/araçlar için kur" demedikçe yalnız kendi çalıştığın aktif platform için kur/güncelle; çoklu kurulum istendiyse önce PC'de gerçekten kurulu olan platformları doğrula ve yalnız kurulu olanlara kur (ör. Claude Code kurulu değilse `.claude/` veya Claude kurulumu yapma). Kurulumda kendi platformunun güncel becerisini (`skill`), yetmezse resmî dokümantasyonunu (`02-dokumantasyon/`) esas alarak en uygun yerel yöntemi uygula; `platformlar.md` ve envanter komutlarını yalnız başlangıç referansı olarak al.
- Mevcut durumu tespit et: envanterdeki her satır için önce kurulu mu, güncel mi diye bak; kurulu ve güncel olanı atla, eksik olanı kur, eskiyi resmî yöntemle güncelle; envanterdeki platforma özel komutları (`Claude Code:`, `Codex:`, `--ai claude`) yalnız o platform aktif hedef veya makinede kuruluysa çalıştır.
- Bağlayıcı depo sınırlarını atlama:
  1) Chrome DevTools MCP için çıplak yapılandırma yazma; kullanıcıya uygulama, profil modu (izole/harici/mevcut) ve port sorarak ~/.agents/tarayici.json dosyasına yaz ve araclar/tarayici/sarmala.mjs ince sarmalayıcısıyla bağla. sarmala.mjs oturum açılışında tarayıcı açmaz (yalnız ilk araç çağrısında tembel başlatır); bu yüzden chrome-devtools tüm platformlarda varsayılan açık (enabled: true / disabled: false / yorumsuz) tutulur.
  2) jev-ultrafast'i destekleyici güç olarak --with-executables-from browser-harness ile kur (browser-harness-mcp kurma); çalıştırırken kişisel Chrome'a dokunma, tarayici.ps1/tarayici.mjs ac veya tarayici.json portundan BU_CDP_URL=http://127.0.0.1:<port> ver.
  3) context-mode'u hook olarak kurma; yalnızca talep anında context-mode server alt komutuyla çalıştır.
  4) trace-mcp'yi stdio olarak tut; serve-http daemon'ını kapalı bırak (tek sürekli daemon claude-mem worker).
  5) ripwire için yalnız CLI + beceri kur; opsiyonel MCP sunucusunu kurma.
  6) arac-rolleri.md uyarınca her rolde tek sahip olsun; görev araçlarını (rea, blender, mcp-gsc, geo-mcp) varsayılan kapalı tut ve toplam aktif araç yüzeyini 180 sınırının altında tut.
  7) godot-export-game ve vibesec ad normalleştirmelerini koru.
  8) Mevcut global kural dosyasını yedekle (en yeni iki yedek kalsın), sonra AGENTS-en.md içeriğini global kural dosyasına sıfırdan ve birebir yaz.
  9) 03-denenecekler/ ve 04-alternatifler/ dizinlerini okuma, değiştirme, kurma; envanterde "doğrulanmalı" satırlarını atla.
- İdempotent çalış, hafıza katmanlarını (claude-mem epizodik + docs/kararlar semantik) ve eski MCP/hook kalıntı temizliğini (.env ve kullanıcı verisine dokunmadan) uygula; kapanışta hafiza-bakim.mjs ve karar.mjs denetle sonuçlarını ekle.
- Raporu Türkçe ver: tespit edilen platform, seçilen kurulum yöntemi, kural dosyası yolu, yedek yolu, kurulan / güncellenen / atlanan / hatalı satır listesi. Rapor secret, token veya kişisel veri içermesin.
```

İstem metni şu davranışları ajana zorunlu kılar: arama indeksine takılmadan `git clone` veya `llms-full.txt` ile erişim, platforma göre esnek kurulum yöntemi, sarmalayıcı ve devre dışı bırakma sınırlarına tam uyum, yedekleme ve raporlama.
