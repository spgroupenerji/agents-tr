---
description: "Araç rolleri ve sahipliği: rol başına tek sahip, olay ve depo sahipliği, çekirdek/opsiyonel kapsam, kaynak bütçesi, ölçüm, bellek kuralları ve çakışma kuralları."
version: "v202612171748"
---

# Araç Rolleri ve Sahiplik

Tek sahip: aynı sorunun, aynı verinin ve aynı olayın tek aracı olur. İkinci araç yalnız gözlemci kalır; aynı soruya iki araç çağrılmaz.

## Roller

| Rol | Sahip | Benzersiz kanıt | Sınır |
| --- | --- | --- | --- |
| Doküman gerçeği | context7 | Kullanılan sürümün resmî dokümanı (`query-docs` `version` parametresiyle) | Sürümsüz "en yeni" bilgi kanıt sayılmaz |
| Dosya keşfi ve kalite kapısı | ripwire | Görev için doğru dosyalar (`--for`), etki alanı, test seçimi, `--edit-check` / `--quality-delta` / `--test-gate` | Yalnız CLI + beceri + yerel araç köprüsü yüzeyi (`ripwire` aracı); hook yok |
| Sembol grafiği ve öğrenme | Trail-Code | Çağrı grafiği (`trail callers`, `trail_trace_calls`), dosya API yüzeyi, depo haritası, learnings, `trail check` | Hook yok; `trail blast` kullanılmaz (etki alanı ripwire'ın); ajan yüzeyi yerel araç köprüsü (`trail` aracı) |
| Sembol ve düzenleme | serena | LSP referansı, güvenli düzenleme, yeniden adlandırma | Sürekli aktif ve köprü dışı: kendi LSP sürecini korur, `yerel-araclar.mjs` içine alınmaz (tek atımlık sarmalama soğuk başlatma cezası üretir); sembol/LSP işinde doğrudan çağrılır; `tools` yüzeyi korunur (v2 REPL token kazancına karşı kısıtlamanın güvenlik sınırı olmaması ve kurulu ajanların 21 araçlık yüzeyi beklemesi nedeniyle); Windows'ta PHP referansı ripwire/grep ile çapraz doğrulanır |
| Bağlam sıkıştırma | context-mode | Büyük çıktıyı bağlam dışına taşır; ZCode'da resmî hook'lar büyük Read/Bash/WebFetch çıktısını otomatik sandbox'a yönlendirir | Yalnız büyük dış çıktı/log için; Code Mode çıktısı özet olabilir — sayı, hash ve tam liste Bash ile teyit edilir; hook'lar yalnız desteklenen platformda (ZCode pilotu) |
| Windows komut yürütme ve web özeti | fastsh | Kalıcı süreçte komut yürütme, `run_batch` ile paralel toplu komut ve `fetch` ile web içeriğini yapısal haritaya indirme | Yalnız Windows 10/11; MCP-only kurulur (kural/kanca yok); komut çıktısı fastsh'ın çıktı bütçesiyle sınırlanır, context-mode yalnız fastsh dışı büyük çıktıda çağrılır; doküman gerçeği context7'de kalır |
| Bellek (karar) | Trail learnings | Koda bağlı karar, çürütülen alternatif, dikkat noktası | `docs/` serbest nottur; kanıt sayılmaz |
| Tarayıcı denetim | chrome-devtools (`sarmala.mjs`) | DOM/CSS/ağ/konsol/performans denetimi ve görsel doğrulama; tüm platformlarda sürekli aktif; ilk araç çağrısında tembel başlatılır | Yalnız ayrılan Chrome'un kendi profili; kişisel Chrome'a dokunulmaz; kira sahibi `ajan-pid`, çıkışta kira bırakılır, başka kiracı varken sahipsiz kapatma reddedilir |
| Tasarım kararı (marka standardı) | awesome-design-md (`DESIGN.md`) | Proje `DESIGN.md` standardı | `07-arayuz-tasarimi/` kataloğunda dışlanan veri satırıdır; elle kopyalanırsa geçerli; öncelik bu satırdadır |
| Web platformu doğruluğu | modern-web-guidance | HTML/CSS/JS API kılavuzları, güncel platform davranışı | Tasarım kararı değil; API/seçici kullanımı öncesi; `08-web-kodlama-ve-hareket/` proje grubunda, projeye kurulunca geçerli |
| Hareket ve mikro etkileşim kararı | emilkowalski becerileri (`animate`, `apple-design`, `mobile-native`) | Easing/süre, jest/sayfa geçişleri | `impeccable` denetimi bu kararları üretmez, denetler; `08-web-kodlama-ve-hareket/` proje grubunda, projeye kurulunca geçerli |
| Arayüz denetimi (anti-slop) | impeccable | Üretilmiş görünümün tespiti ve cilası | Karar sahibi değil; emil + DESIGN.md karar verir; `07-arayuz-tasarimi/` proje grubunda, projeye kurulunca geçerli |
| Kod sadeliği (yapı) | ponytail | Yapısal boyut ve bağımlılık sınırı | Davranışı değiştiren temizlik yapmaz |
| Davranışı bozmadan temizlik | simplify-codebase | Ölü kod/tekrar konsolidasyonu | Yeni bağımlılık eklemez; ponytail'in sınırında çalışır |
| Güvenlik denetimi | vibesec | Web kodu güvenlik taraması | Satır konumlu inceleme alternatif havuzdadır (open-code-review); vibesec güvenlik derinliğidir |

## Hazırlık kanıtı

Görev başında yalnız dokunulacak araç denetlenir; tüm araçlar taranmaz. `yerel_durum.hazirlik` varlık kanıtı verir: `var`, `yok`, `kismi`, `proje-yok`, `canli-dogrulanmadi`. `var` çalışırlık değildir; MCP el sıkışması, Serena LSP ve Trail `check` canlı kanıtı ayrıdır (`dogrula --canli`). `yok` satırında 4.8 uygulanır (dur, onay iste); `canli-dogrulanmadi` canlı kanıtla kapatılmadan hazır sayılmaz. Trail `init` proje yazımıdır (`agents-tr` içinde yasak); superpowers becerileri ve proje-kur çalışma zamanı önkoşuldur, rol değildir.

## Olay sahipliği (hook)

| Olay | Sahip | Kural |
| --- | --- | --- |
| SessionStart | yerel araç köprüsü (`--talimat`; yalnız ZCode) ve context-mode (`hook.mjs`; ZCode pilotu) | ZCode araç şemalarını erteler ve MCP `instructions`'ı modele iletmez (2026-12-02 oturum ölçümü); köprünün talimatı kancayla taşınır. Eklenti kancalarına dokunulmaz; ripwire ve Trail-Code'un SessionStart kancası kaldırılır; context-mode'un resmî kancası korunur |
| UserPromptSubmit, PreToolUse, PostToolUse | context-mode (ZCode pilotu) | Yalnız resmî `hook.mjs` mutlak Node yoluyla `--agent zcode` ile çalışır ve büyük araç çıktısını sandbox'a yönlendirir; ripwire, Trail-Code ve fastsh hook'suz çalışır; onay dışı ikinci hook kurulursa kaldırılır |
| Stop | kapanış denetçisi (`araclar/kapanis-denetle.mjs`; yalnız Antigravity) | Son `PLANNER_RESPONSE`'u §2.8 biçimine göre denetler; `executionNum` ≥ 10 olan karmaşık kapanışta uymayan raporu en fazla iki kez geri iter; `continuationActive` ve basit yanıt durdurulmaz. Diğer platformlarda taşıyıcı doğrulanmadı |

## Depo sahipliği

| Veri | Depo | Yazan | Yeniden üretilebilir |
| --- | --- | --- | --- |
| Kod haritası | proje kökünde `graft/` (git dışı) | Trail-Code | Evet (`trail build`) |
| Karar ve öğrenme (depo) | proje kökünde `.trail/learnings/` | Ajan (`trail note`) | Hayır; git ile taşır (`--team`) ya da `~/.trail` içinde kalır (`--just-me`) |
| Kişisel öğrenme | `~/.trail/` | Ajan (`trail note --personal`) | Hayır |
| Araç çıktısı | context-mode | context-mode | Evet |
| Serbest not | `docs/` | Kullanıcı | Kuralsız not defteri |
| Araştırma notu | `md/` (izlenmeyen) | Kullanıcı | Kuralsız araştırma defteri; denetim kapsamı dışında |

## Kaynak bütçesi

- Sürekli daemon yok: çekirdek araçların hiçbiri arka plan süreci çalıştırmaz.
- MCP sunucuları ajan oturumuyla başlar, oturumla biter (stdio).
- Tarayıcı tek paylaşımlı örnek olarak çalışır ve denetçi tarafından yönetilir; ayrı örnek yalnız `--ayri` ile açılır. Ayrılan Chrome 9222–9228 aralığını kullanır, köprüler ajan başına sabit aralıktadır (DSH 9232–9235, ZCode 9236–9239, Antigravity 9240–9243, OpenCode 9244–9247, VS Code 9264–9267, Qoder 9268–9271, CodeBuddy 9272–9275, Cline 9276–9279, Codex 9280–9283, Gemini 9284–9287; MCP girdisinde `env.TARAYICI_AJAN`, değerler platformlar.md normalizasyon tablosunda). Eşzamanlı ajanlar aynı profili paylaşır; her ajan yalnız kendi `new_page` ile açtığı sayfada (`pageId`) çalışır, başka sayfaya dokunmaz; kullanıcının elle açtığı örnek kapatılmaz.

## Ölçüm

- `araclar/olcum.mjs` platform oturum kayıtlarını **salt okunur** okur: ZCode `db.sqlite`, OpenCode `opencode.db`, Antigravity konuşma DB'leri (kısmi) ve platformların ortak köprü JSONL kaydı. Mesaj içeriği okunmaz; yalnız çağrı, hata, bayt ve token toplamı raporlanır.
- Ajan döngüsünde çağrılmaz; haftalık ya da CI'da çalışır. Eşikler ölçümle belirlenir: Edit hata oranı, Bash okuma payı, ≥100 istekli turn, zirve bağlam, compaction.
- Kapanış: `--kapanis` son oturumun **Araç | Çağrı | Tespit** tablosunu (satır başına bir araç; tespitte hata, Bash okuma/arama payı; köprü kaçırması yalnız kod dosyası düzenlendiyse) ve altında tek satır toplamı (araç çağrısı, turn, model isteği, token/cache, compaction) verir; köprü, Bash okuma/arama ve uzun tur sapma uyarılarını yazar. Çıktı, kapanış raporunun **1. maddesine** (Nasıl geldim?) kaynak olur; "Ters giden" buradaki uyarıları kullanır.
- Köprü her `ripwire`/`trail` çağrısını `~/.agents/agents-tr/kullanim/yerel-araclar.jsonl` dosyasına yazar; platformlar arası ortak kayıttır.
- Kapanış denetçisi her kararı `~/.agents/agents-tr/kullanim/kapanis-denetle.jsonl` dosyasına üst veri olarak yazar (oturum, `executionNum`, karar, neden, satır; rapor metni yazılmaz). Antigravity Stop kancası `~/.gemini/config/hooks.json` içindedir; ZCode, OpenCode ve DSH'de kapanış taşıyıcısı yoktur.

## Bellek kuralları

1. Kaydedilen anlar: kullanıcı ajanı düzelttiğinde; bir yol denendi ve elendiğinde; yeniden keşfedilmesi zahmetli bir karar verildiğinde. Ajan `trail note --title "<karar>"` yazar (metin stdin'de; **Decided**, **Tried and ruled out**, **Watch out** bölümleriyle).
2. Learning kısa özettir: konuşma dökümü ve gizli bilgi yazılmaz.
3. "Böyle karar verilmişti" iddiası yalnız learning ile kanıtlanır; ham oturum geçmişi ve serbest not kanıt sayılmaz.
4. Commit'ten önce `trail check` çalıştırılır; çakışmada karar düzeltilir ya da commit mesajında gerekçesi yazılır.
5. Aynı bilgi iki yere elle kopyalanmaz. Ayrıntı: [hafiza-politikasi.md](hafiza-politikasi.md).

## Yüzey önceliği ve beceri yapısı

1. **Çalıştırılabilir yüzey önce:** aracın npm/uv/pipx/ikili/MCP biçimi varsa kullanıcı düzeyinde bir kez kurulur (`%APPDATA%\npm`, `~/.local/bin`, `~/.agents/agents-tr`); platforma yalnız MCP girdisi, eklenti kaydı ve kanca yapılandırması yazılır. Aynı araç için ikinci bir çalıştırılabilir yüzey (ayrı MCP, hook, kopya) açılmaz.
2. **Skill sınırı:** skill, çalıştırılabilir yüzeyi olmayan ya da MCP/CLI'ın taşımadığı iş akışı bilgisini taşıyan araç içindir; MCP/CLI'ı saran skill kurulmaz. `01-yuklenecekler/` çekirdek becerileri kanonik `~/.agents/skills` köküne kurulur ve sürekli aktiftir; `02-opsiyoneller/` becerileri seçildiğinde aynı köke global kurulur.
3. **Kapsam dışı proje becerileri:** `03`–`11` proje dizinleri kullanıcı içindir; kurulum ve güncelleme sırasında ajan bu havuza bakmaz. Kullanıcı buradan bağlantı seçip ayrıca komut verirse isteğe bağlı harici beceri paketleri (~/.agents/agents-tr/proje-kur/paketler/<paket>.json manifesti) `skills-yukle.mjs` ile çalışılan projenin `.agents/skills` dizinine yüklenebilir. `ripwire` için yalnız `ripwire-quality-bar` ve `ripwire-change-check` kanonik `~/.agents/skills/` altında aktiftir.
4. **Trail/ripwire/serena:** serena MCP (sembol/LSP düzenleme), Trail CLI + köprü `trail` (çağrı grafiği/learnings), ripwire CLI + köprü `ripwire` (dosya keşfi/etki/test kapısı). Hook yok; çakışma skill ile değil, tek yüzey ve rol tablosuyla çözülür.

## Çakışma kuralları

1. Aynı olayda iki hook varsa biri kaldırılır; ZCode eklenti kancaları ve köprünün `--talimat` talimat kancası bu sayıya girmez.
2. Aynı soruya iki araç cevap verebiliyorsa rol tablosu geçerlidir; ikinci çağrı yapılmaz.
3. Kurulumcu config'e yazmadan önce yedek alır, idempotent yazar, doğrular; kalıntı bırakırsa geri alır.
4. Sağlık sessiz kalamaz: kopuk MCP, ölü süreç ve port çakışması raporda görünür.

## Araç yüzeyi ve taşıyıcı

- `01-yuklenecekler/` kataloğundaki çekirdek MCP sunucuları (`context7`, `yerel-araclar`, `serena`, `context-mode`, `chrome-devtools`) tüm kurulu ajanlarda, Windows'ta ayrıca `fastsh` **sürekli aktiftir**; görev bazlı MCP açma/kapama yoktur. `02-opsiyoneller/` kataloğundaki MCP'ler (`docling`, `officecli`) kurulum planında üç seçenekle (hepsini kur / hiçbirini kurma / seçimli kur) sunulur; seçilenler çekirdek sunucularla aynı kuralla **global ve sürekli etkin** olur, seçilmeyen hiç kurulmaz.
- **MCP araç yükleme modu:** sürekli aktif, sunucunun bağlı ve etkin olmasıdır; araçlar pasife alınmaz. Platform yerel ertelemeyi destekliyorsa (ZCode `ToolSearch`, Antigravity lazy, OpenCode Code Mode, DSH `toolLoading: on-demand`) şema her istekte gönderilmez. `eager: true`, `codemode: false` ve `toolLoading: eager` yalnız küçük/sık araçta bilinçli istisnadır; ağır sunucularda kullanılmaz. Doğrulanmış matris: [platformlar.md](../platformlar.md).
- `03`–`11` proje dizinleri kurulum/güncelleme kapsamı dışındadır ve global ajan yapılandırmasına yazılmaz; yalnızca kullanıcı bir bölümün linkini yapıştırıp ayrıca komut verdiğinde yalnız o bölümün araçları ilgili projede kurulur.
- Ölçüm: `node araclar/dogrula.mjs --cevre` her platformun etkin ve kapalı sunucularını listeler; sürümsüz paket, yinelenen sunucu, köprü kopyası hash'i, anayasa boyutu, sunucu başına izinli `--agent` değeri ve ağır sunucularda `eager`/`codemode: false`/`toolLoading` yükleme modu denetlenir. `--canli` çekirdek MCP'leri (`yerel-araclar`, `context-mode`, `serena`) el sıkışmayla dener; `--sema` etkin stdio sunucularının araç sayısını ve şema baytını ölçer; `--json` makine okunur rapor verir.
- Beceri yüzeyi: her platform yalnız tek beceri dizini okur ([KURULUM.md](../KURULUM.md) §0, 10); `dogrula --cevre` her beceri kökünün sayısını ve yinelenen adları listeler.
- Yerel araç köprüsü tek yüzeydir: 3 kaba araç (`yerel_durum`, `ripwire`, `trail`) ≈ 2,5 KB şema; ripwire ve Trail'in ayrı MCP girdileri kaldırıldı; code-mode modülü (`araclar.mjs`) katalog maliyeti taşımaz.
- Tetikleyici tek kaynak köprü talimatıdır (`TALIMAT`): DSH 0.1.2-rc.1'de şemalar tam gönderilir; 0.3.0-rc.2+ sürümde `toolLoading: on-demand` ile araç başına katalog satırı görünür ve şema `load_tools` ile gelir. ZCode'da şemalar ertelenir ve `instructions` iletilmez, talimat `SessionStart` kancasıyla (`--talimat`, `hooks.enabled: true`) modele ulaşır; Antigravity ve OpenCode'da taşıyıcı doğrulanmalı.
