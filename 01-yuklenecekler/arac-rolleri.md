---
description: "Araç rolleri ve sahipliği: rol başına tek sahip, olay ve repo sahipliği, çekirdek/opsiyonel kapsam, kaynak bütçesi, ölçüm, bellek kuralları ve çakışma kuralları."
version: "v202701020152"
---

# Araç Rolleri ve Sahiplik

Tek sahip: aynı sorunun, aynı verinin ve aynı olayın tek aracı olur. İkinci araç yalnız gözlemci kalır; aynı kanıt için iki araç çağrılmaz.

## Roller

| Rol | Sahip | Benzersiz kanıt | Sınır |
| --- | --- | --- | --- |
| Doküman gerçeği | context7 | Kullanılan sürümün resmî dokümanı (`query-docs` `version` parametresiyle) | Sürümsüz "en yeni" bilgi kanıt sayılmaz |
| Değişiklik kapıları (keşif yedeği) | ripwire | Etki alanı (`--impact`), test seçimi (`--affected`), test kapısı (`--test-gate`), düzenleme sözleşmesi (`--edit-check` → `duzen_kontrol`), kalite farkı (`--quality-delta` → `kalite_kapi`), silme güvenliği (`--safe-delete` → `silme_kontrol`) | CLI + 16 kullanıcı becerisi (`ripwire-*`, katkıcı becerisi hariç) + köprü `ripwire` aracı; beceriler iş akışını anlatır, komut örnekleri köprü eylemine eşlenir (doğrudan CLI çağrılmaz); Windows'ta kanca kurulmaz (ripwire CLI'da `--hook` bayrağı yoktur; upstream kanca yolu `skills/install.sh --hook` Windows'ta sınanmamış) |
| Kod grafiği, bağlam ve öğrenme (ana kod aracı) | Trail-Code (köprü `trail`) | Repo haritası (`harita`), kod bulma (`ara`), tüm eşleşmeler (`hepsi`), çağrı zinciri (`cagri`), dosya API yüzeyi (`sembol`), aktif öğrenme okuma/arama (`oku`), öğrenme yazma (`not`; `touches`/`replaces`) ve commit denetimi (`kontrol`) — tek `yerel-araclar` `trail` aracı (sıcak süreç içi `callTool(dizin)` + sürüm kırılmasında CLI yedek) | Ayrı `trail mcp` sunucusu kurulmaz (3 platformda tek yüzey, 0 şema tekrarı, Antigravity'de kurulum dizini sorununu `dizin` ile çözer); sorgular grafiği otomatik tazeler; harita `trail build` ile kurulur; `trail blast` kullanılmaz (etki alanı ripwire'ın) |
| Sembol ve düzenleme | serena | LSP referansı, güvenli düzenleme, yeniden adlandırma, düzenleme sonrası tanı (`get_diagnostics_for_file`) | Sürekli aktif ve köprü dışı: kendi LSP sürecini korur, `yerel-araclar.mjs` içine alınmaz (tek atımlık sarmalama soğuk başlatma cezası üretir); sembol/LSP işinde doğrudan çağrılır; `tools` yüzeyi korunur (v2 REPL token kazancına karşı kısıtlamanın güvenlik sınırı olmaması ve kurulu ajanların `excluded_tools` ile 14 araçlık proje yüzeyini beklemesi nedeniyle); `.serena/project.yml` `excluded_tools`: ``onboarding`, `search_for_pattern`, `read_memory`, `write_memory`, `edit_memory`, `delete_memory`, `rename_memory`, `list_memories`` (altı bellek aracı ve `.serena/memories/` kapalıdır; karar kanıtı yalnız Trail learnings'tedir; yazıcı `node araclar/serena-proje.mjs --proje <dizin>`); Windows'ta PHP referansı ripwire/grep ile çapraz doğrulanır; desteklenen istemcide (ZCode) resmî kancalar: activate/remind/reset/cleanup |
| Bağlam sıkıştırma | context-mode | Büyük çıktıyı bağlam dışına taşır; `ctx_resume` sıkıştırma/oturum devamı durumunu, `ctx_index`+`ctx_search` büyük dosya/rapor/URL'yi, `ctx_execute` komut çıktısını işler; ZCode'da resmî hook'lar büyük Read/Bash çıktısını `ctx_execute`'a, WebFetch'i `ctx_index`+`ctx_search`'e yönlendirir; kancasız platformlarda MCP araçları elle çağrılır (otomatik yönlendirme yok) | Yalnız büyük dış çıktı/log/doküman için; `ctx_batch` Windows dışında (fastsh yok) çoklu komut yüzeyidir; Code Mode çıktısı özet olabilir — sayı, hash ve tam liste Bash ile teyit edilir; hook'lar yalnız ZCode pilotunda ve context-mode'un kendi kanonik setup biçimiyle kurulur (fastsh matcher genişletmesi yok), diğer platformlarda yalnız MCP |
| Windows komut yürütme ve web özeti | fastsh | Kalıcı süreçte komut yürütme, `run_batch` ile paralel toplu komut ve `run` içinde yerleşik `fetch` ile web içeriğini yapısal haritaya indirme (MCP yüzeyi 3 araç: `run`, `run_batch`, `session`) | Yalnız Windows 10/11; MCP + kural bloğu + PreToolUse zorlayıcı kanca (`install --with-rules`); `fetch` ayrı MCP aracı değildir; komut çıktısı fastsh'ın çıktı bütçesiyle sınırlanır; büyük çıktı fastsh kanalından gelse de context-mode ile işlenir; doküman gerçeği context7'de, WebFetch yönlendirmesi context-mode'dadır |
| Bellek (karar) | Trail learnings | Koda bağlı karar, çürütülen alternatif, dikkat noktası | `docs/` serbest nottur; kanıt sayılmaz |
| Tarayıcı (günlük iş + derin teşhis) | Çift vitesli CLI: `agent-browser` (`tarayici.mjs ab`) ve `chrome-devtools` CLI + beceriler (`tarayici.mjs cd`) | Günlük iş ve normal okuma (`ab`, snapshot-öncelikli): `snapshot -i` + `@eN`, `click --observe`/`fill`/`press`, `wait`, `find`, `get text`/`read`, `batch`; ekran görüntüsü yalnız kullanıcı isterse ya da DOM gösteremiyorsa; derin teşhis ve cerrahi DOM ölçümü (`cd`): `evaluate_script`, heap snapshot karşılaştırma, dominator/retainer, performans/LCP içgörüsü, source-map'li hata ayıklama; ikisi de aynı ayrılmış Chrome'a CDP ile bağlanır; tüm platformlarda sürekli etkin CLI sarmalayıcıları, ilk araç çağrısında tembel başlatılır; bağlı sekme kapanınca sarmalayıcı yeni sekme bağlayıp komutu tekrarlar; ham `agent-browser`/`chrome-devtools` çağrılmaz | Yalnız ayrılan Chrome'un kendi profili; kişisel Chrome'a dokunulmaz; kira sahibi daemon PID'si (`ab-<pid>` / `cd-<pid>`), kapanınca kira budanır; başka kiracı varken sahipsiz kapatma reddedilir; chrome-devtools MCP girdisi yoktur; ZCode `browser-use` eklentisi kapalıdır; kurulu tarayıcı ve `ripwire-mcp` becerileri `araclar/beceri-uyarla.mjs` ile `agents-tr:uyarlama` bloğu alır; ilk tarayıcı çağrısından önce eşleşen beceri (`agent-browser` / `chrome-devtools-cli`) yüklenir; Chrome/CDP ön koşulu yoktur: sarmalayıcı ayrılmış Chrome'u ilk çağrıda tembel başlatır; tarayıcı/CLI yokluğu `tarayici.mjs durum` ve `ab --version` denemeden bildirilmez; `sp-google-web-ai` dahil tarayıcı becerileri `agents-tr:uyarlama` bloğunu alır |
| Tasarım kararı (marka standardı) | awesome-design-md (`DESIGN.md`) | Proje `DESIGN.md` standardı | `08-arayuz-tasarimi/` kataloğunda dışlanan veri satırıdır; elle kopyalanırsa geçerli; öncelik bu satırdadır |
| Web platformu doğruluğu | modern-web-guidance | HTML/CSS/JS API kılavuzları, güncel platform davranışı | Tasarım kararı değil; API/seçici kullanımı öncesi; `09-web-kodlama-ve-hareket/` proje grubunda, projeye kurulunca geçerli |
| Hareket ve mikro etkileşim kararı | emilkowalski becerileri (`animate`, `apple-design`, `mobile-native`) | Easing/süre, jest/sayfa geçişleri | `impeccable` denetimi bu kararları üretmez, denetler; `09-web-kodlama-ve-hareket/` proje grubunda, projeye kurulunca geçerli |
| Arayüz denetimi (anti-slop) | impeccable | Üretilmiş görünümün tespiti ve cilası | Karar sahibi değil; emil + DESIGN.md karar verir; `08-arayuz-tasarimi/` proje grubunda, projeye kurulunca geçerli |
| Kod sadeliği (yapı) | ponytail | Yapısal boyut ve bağımlılık sınırı | Davranışı değiştiren temizlik yapmaz |
| Davranışı bozmadan temizlik | simplify-codebase | Ölü kod/tekrar konsolidasyonu | Yeni bağımlılık eklemez; ponytail'in sınırında çalışır |
| Güvenlik denetimi | vibesec | Web kodu güvenlik taraması | Satır konumlu inceleme alternatif havuzdadır (open-code-review); vibesec güvenlik derinliğidir |

## Hazırlık kanıtı

Görev başında yalnız dokunulacak araç denetlenir; tüm araçlar taranmaz. `yerel_durum.hazirlik` işlev kanıtı verir: kod aracı `indeksli`/`indeksiz`/`proje-yok`/`yok` (`.trail` dizini tek başına indeks değildir; `.trail/cache/.graph/wiring.json` ya da eski `graft/.graph/wiring.json` aranır), dil sunucusu `yapilandirilmis`/`yapilandirilmamis`/`yok` (`.serena/project.yml` içinde dolu `language_servers`; proje dosyalarının dilleri `language_servers` kapsamı dışındaysa `uyarilar`a yazılır; `excluded_tools` denetimi eksikse not düşülür), kapsam aracı `var`/`yok` (ripwire sürümü), node önkoşulu (ZCode context-mode kancaları için ≥24.15), destek `superpowers`/`proje-kur`. `var` çalışırlık değildir; MCP el sıkışması, Serena LSP ve Trail `check` canlı kanıtı ayrıdır (`dogrula --canli`; 2026-12-19 ölçümü: `serena project health-check` taze süreçte `.mjs` sembollerini çalıştırdı; oturum süreci sıfır dil sunucusuyla kalınca tüm Serena araçları hata verdi). `hazirlik.yonlendirme` çalışan ilk basamağı ve ilk çağrıyı söyler; oturum açılış kancası aynı özeti canlı blok olarak talimatın önüne koyar. `yok` satırında 4.8 uygulanır (dur, onay iste); `canli-dogrulanmadi` canlı kanıtla kapatılmadan hazır sayılmaz; basamak düşüşü düşüş ilkesiyle bildirilir ve kaydedilir (`arac-talimati.md`). Trail haritası `trail build` ile kurulur (`init` gerekmez; `init` yalnız ajan kablolamasıdır, bu repoda yasak); superpowers becerileri ve proje-kur çalışma zamanı önkoşuldur, rol değildir. Kancalar yalnız oturum açılışında okunur; yazıcılardan sonra tek yeniden başlatma gerekir; oturum içinde değişen kancalar açılış dışı olaylarda `Kancalar bu oturum başladıktan sonra değişti` satırıyla uyarılır.

## Kanca karar matrisi

Tek doğruluk kaynağı budur: kurulan her kanca bu matriste yer alır, matris dışı kanca kurulmaz; kurulumun bıraktığı matris dışı kanca kaldırılır ([KURULUM.md](../KURULUM.md) Aşama 3b). Eklenti ve platform kaynaklı kancalara dokunulmaz. Kurulum adımları: [KURULUM.md](../KURULUM.md) Aşama 3.

| Olay | Kanca | Koşul | Karar |
| --- | --- | --- | --- |
| SessionStart (`startup\|resume\|fork\|clear\|compact`) | köprü `--talimat` | her zaman | `additionalContext`: oturuma özgü hazırlık kanıtı, ≤ 2 KB aktif `.trail/learnings/` özeti ve kısa yönlendirme; araç sırası yinelenmez (kural dosyasındaki statik `agents-tr:tools` bloğunda) |
| | context-mode `hook.mjs --agent zcode` | her zaman | `additionalContext`: durum/ipucu; önceki oturum varsa `ctx_resume` çağrısı |
| | Serena `activate --client zcode` | her zaman | `additionalContext`: projeyi etkinleştir, kılavuzu oku |
| UserPromptSubmit | context-mode | her zaman | eşleşen günlük ipucu |
| PreToolUse · `Bash` | fastsh `hook zcode` | muafiyet imzası **var** → `{}`; yok → **deny** (fastsh'a yönlendir) | 1. öncelik |
| | context-mode | yalnız fastsh'in bıraktığı çağrıda: tek dosya dökümü / curl-wget / build → **deny** (`ctx_execute`) | 2. öncelik |
| | Serena `remind --client zcode` | ardışık 3 kod okuma/grep → **deny** (sembol aracı) | sayar |
| PreToolUse · `Read` | context-mode | tam dosya > 16.384 B → **deny** (`ctx_execute`) | 1. öncelik |
| | Serena `remind` | kod dosyası okuma sayacı | sayar |
| PreToolUse · `WebFetch` | context-mode | `WebFetch` → **deny** (`ctx_index` + `ctx_search` yönlendirmesi) | yönlendirir |
| PreToolUse · `^(Edit\|Write\|mcp__serena__.*\|mcp__fastsh__.*\|mcp__yerel-araclar__ripwire)$` | köprü `--duzen-kapisi` | Yalnız anlamlı çağrılar işaret koyar: Serena sembol incelemesi (`get_symbols_overview`/`find_symbol`/...) ve ripwire hazırlık eylemi (`kod_ara`/`etki`/`test_sec`); mevcut kod dosyasında Serena incelemesi, tüm kod yazmalarında (yeni dosya ve `run_batch cmds/jobs` dahil) ripwire hazırlığı yoksa her deneme → **deny** (tek-seferlik bypass yok) | sayar; fail-open |
| PostToolUse | context-mode | ZCode'da etkisiz: ZCode sözleşmesi PostToolUse araç çıktısını değiştirmez; büyük çıktı fastsh `max_output_bytes` + taşma dosyasıyla sınırlanır | |
| | Serena `reset --client zcode` (`^mcp__serena__.*$`) | başarılı sembol çağrısı → sayacı sıfırla | sessiz |
| Stop | Serena `cleanup --client zcode` | oturum verisini sil (`~/.serena/hook_data/<oturum>`) | sessiz |
| | köprü `kapanis-denetle.mjs` | ZCode ve Antigravity kapanış raporu denetimi (karmaşık turda §2.8 biçimi; en fazla iki geri itme) | denetler |

Çakışma kuralı (ZCode): aynı olayda birden çok kanca bulunabilir; her kanca farklı bir koşula karar verir. Aynı koşula iki kanca karar veriyorsa öncelik sırası yazılır ve düşük önceliğinkinin koşulu daraltılır ya da kaldırılır.

**Diğer platformlar:** Antigravity'de `agents-tr-talimat` (SessionStart, `yerel-araclar.mjs --talimat`; `injectSteps` ile hazırlık + ≤ 2 KB aktif öğrenme özeti), `fastsh-enforce` (PreToolUse, `run_command`), `agents-tr-cwd` (PreToolUse, `call_mcp_tool|mcp_.*`; fastsh çağrısında eksik `cwd`'yi oturum çalışma diziniyle tamamlar, her durumda `allow` döner, asla engellemez) ve `agents-tr-kapanis` (Stop) kurulur — farklı olay/eşleşme, çakışma yok; OpenCode'da kanca kurulmaz.

**Bilinen sürtünmeler:** fastsh üzerinden yapılan `rg`/`cat` Serena `remind`'ine görünmez (yalnız `Read|Bash` sayar) — kabul edilmiş sınırlama; rol sırası blokunda sembol işinde Serena açıkça birinci sıradadır. Kanca gecikmeleri (2026-12-19, örnek yüklerle üçer kez): fastsh ≈ 95 ms · Serena `remind` ≈ 205 ms, `activate` ≈ 195 ms · context-mode ≈ 115 ms; bir `Bash` çağrısında üçü birlikte en çok ≈ 0,4 s (zaman aşımı 5 s, upstream değeri). ZCode kancaları yalnız oturum açılışında yüklenir (2026-12-19, ZCode 4.2.1 ölçümü); doğrulama yeni oturumda yapılır.

## Repo sahipliği

| Veri | Repo | Yazan | Yeniden üretilebilir |
| --- | --- | --- | --- |
| Kod haritası | proje kökünde `.trail/cache/` (git dışı; eski `graft/`) | Trail-Code | Evet (`trail build`) |
| Karar ve öğrenme (repo) | proje kökünde `.trail/learnings/` | Ajan (`trail note`) | Hayır; bu repoda `.trail/` git dışı ve yerel (hafıza politikası istisnası); genel kurulumda `trail init --team` ile git'e girer, `--just-me` seçilirse `~/.trail` içinde kalır |
| Kişisel öğrenme | `~/.trail/` | Ajan (`trail note --personal`) | Hayır |
| Serena bellek araçları (kapalı) | `.serena/memories/` kaldırıldı; altı bellek aracı `excluded_tools` kapsamında | — | Karar kanıtı yalnız Trail learnings'tedir; ikinci hafıza katmanı yoktur |
| Kalite kapısı istisnası | proje kökü `.ripwire_quality_acks` (git dışı) | Ajan (`ripwire --quality-ack`) | Hayır; gerekçeli kısa dönem churn kabulü, kalite kapısı raporunda görünür |
| Araç çıktısı | context-mode | context-mode | Evet |
| Serbest not | `docs/` | Kullanıcı | Kuralsız not defteri |
| Araştırma notu | `md/` (izlenmeyen) | Kullanıcı | Kuralsız araştırma defteri; denetim kapsamı dışında |

## Kaynak bütçesi

- Sürekli daemon yok: çekirdek araçların hiçbiri arka plan süreci çalıştırmaz.
- MCP sunucuları ajan oturumuyla başlar, oturumla biter (stdio).
- Tarayıcı tek paylaşımlı örnek olarak çalışır ve denetçi tarafından yönetilir; ayrı örnek yalnız `--ayri` ile açılır. Ayrılan Chrome 9222–9228 aralığını kullanır; köprü portu yoktur. Oturum adı `TARAYICI_AJAN` ya da platform ortamından türetilir (platformlar.md). Eşzamanlı ajanlar aynı profili paylaşır; her ajan kendi oturumu/sekmesiyle çalışır, başka sayfaya dokunmaz; kullanıcının elle açtığı örnek kapatılmaz.

## Ölçüm

- `araclar/olcum.mjs` platform oturum kayıtlarını **salt okunur** okur: ZCode `db.sqlite`, OpenCode `opencode.db`, Antigravity konuşma DB'leri (kısmi: protobuf metadata `call` alanından araç adları sayılır; token/durum ayrıştırma `doğrulanmalı`) ve platformların ortak köprü JSONL kaydı. Mesaj içeriği okunmaz; yalnız çağrı, hata, bayt ve token toplamı raporlanır.
- Ajan döngüsünde çağrılmaz; haftalık ya da CI'da çalışır. **Kabul eşikleri:** Edit hata oranı ≤ %25 (`EDIT_HATA_ORANI_ESIK`; üstü uyarı), kod dosyası düzenlendiyse köprü (ripwire/trail) çağrısı > 0 (yoksa uyarı), Bash okuma+arama ≤ Read çağrısı (üstü uyarı), 100+ istekli uzun turda compaction > 0 (yoksa uyarı); bu eşiklerin altında kalan turda sapma raporlanmaz.
- Kapanış: `--kapanis` son oturumun **Araç | Çağrı | Tespit** tablosunu (satır başına bir araç; tespitte hata, Bash okuma/arama payı; köprü kaçırması yalnız kod dosyası düzenlendiyse) ve altında tek satır toplamı (araç çağrısı, turn, model isteği, token/cache, compaction) verir; köprü, Bash okuma/arama, Edit hata oranı ve uzun tur sapma uyarılarını yazar. Çıktı, kapanış raporunun **1. maddesine** (Nasıl geldim?) kaynak olur; "Ters giden" buradaki uyarıları kullanır.
- Köprü her `ripwire`/`trail` çağrısını `~/.agents/agents-tr/kullanim/yerel-araclar.jsonl` dosyasına yazar; platformlar arası ortak kayıttır.
- Kapanış denetçisi her kararı `~/.agents/agents-tr/kullanim/kapanis-denetle.jsonl` dosyasına üst veri olarak yazar (oturum, `executionNum`/`toolCallCount`, karar, neden, satır; rapor metni yazılmaz). Antigravity Stop kancası `~/.gemini/config/hooks.json` içindedir; ZCode'da aynı betik `hooks.events.Stop` altında Serena `cleanup` ile birlikte çalışır (karmaşık turda `toolCallCount` eşiği; en fazla iki geri itme). OpenCode ve DSH'de kapanış taşıyıcısı yoktur.

## Bellek kuralları

1. Kaydedilen anlar: kullanıcı ajanı düzelttiğinde; bir yol denendi ve elendiğinde; yeniden keşfedilmesi zahmetli bir karar verildiğinde. Ajan köprü `trail` aracıyla (`not`) ya da `trail note --title "<karar>"` komutuyla yazar (metin stdin'de; **Decided**, **Tried and ruled out**, **Watch out** bölümleriyle; dosya bağlantıları `touches`, devralınan eski kayıt `replaces`). Köprü `trail` `kontrol` eylemi `trail check --json`'dır; `--base` yalnız karşılaştırma tabanıdır, `--team`/`--just-me` `trail init` kapsam bayraklarıdır.
2. Learning kısa özettir: konuşma dökümü ve gizli bilgi yazılmaz.
3. "Böyle karar verilmişti" iddiası yalnız learning ile kanıtlanır; ham oturum geçmişi, Serena bellekleri (kaldırıldı) ve serbest not kanıt sayılmaz.
4. Commit'ten önce `trail check` çalıştırılır; çakışmada karar düzeltilir ya da commit mesajında gerekçesi yazılır.
5. Aynı bilgi iki yere elle kopyalanmaz. Serena bellek araçları ve `.serena/memories/` kapalıdır; karar kanıtı ve git-izli kural yalnız Trail learnings'tedir. Ayrıntı: [hafiza-politikasi.md](hafiza-politikasi.md).

## Araç sırası

Görev akışındaki araç kullanım sırasının tek kaynağı [arac-talimati.md](arac-talimati.md)'dir: İngilizce bölüm her platformda kural dosyasına yazılan `agents-tr:tools` bloğunun (araç sırası ve Code Mode notları), Türkçe bölüm yalnız ZCode köprü `--talimat` kancasının kısa yönlendirme metninin kaynağıdır; sıra metni burada kopyalanmaz.

## Yüzey önceliği ve beceri yapısı

1. **Çalıştırılabilir yüzey önce:** aracın npm/uv/pipx/ikili/MCP biçimi varsa kullanıcı düzeyinde bir kez kurulur (`%APPDATA%\npm`, `~/.local/bin`, `~/.agents/agents-tr`); platforma yalnız MCP girdisi, eklenti kaydı ve kanca yapılandırması yazılır. Aynı araç için ikinci bir çalıştırılabilir yüzey (ayrı MCP, hook, kopya) açılmaz.
2. **Skill sınırı:** skill, çalıştırılabilir yüzeyi olmayan ya da MCP/CLI'ın taşımadığı iş akışı bilgisini taşıyan araç içindir; MCP/CLI'ı saran skill kurulmaz. `01-yuklenecekler/` çekirdek becerileri kanonik `~/.agents/skills` köküne kurulur ve sürekli aktiftir; `02-opsiyoneller/` becerileri seçildiğinde aynı köke global kurulur.
3. **Kapsam dışı proje becerileri:** `03`, `05`–`13` proje dizinleri kullanıcı içindir; kurulum ve güncelleme sırasında ajan bu havuza bakmaz. Kullanıcı buradan bağlantı seçip ayrıca komut verirse isteğe bağlı harici beceri paketleri (`araclar/proje-kur/paketler/<paket>.json` manifesti) `agents-tr proje kur --bolum <no,no> --secim <hepsi|hic|ad,ad>` ile çalışılan projenin `.agents/skills` dizinine yüklenebilir. ripwire becerileri, kaynak `skills/` altındaki 16 kullanıcı becerisi olarak kanonik `~/.agents/skills/` altına kurulur (katkıcı becerisi kurulmaz; kurulum kuralı [KURULUM.md](../KURULUM.md) §0'dadır). Beceriler iş akışı referansıdır; köprüde karşılığı olmayan bayraklar (`--dead-code`, `--clones`, `--lint`, `--grep`, `--handoff` vb.) doğrudan çağrılmaz; iş akışı mevcut 8 köprü eylemine eşlenir, karşılığı yoksa görev ripwire dışı araçlarla (Trail/Serena/Context7/Read) yürütülür.
4. **Trail/ripwire/serena:** serena MCP (sembol/LSP düzenleme ve düzenleme sonrası tanı; desteklenen istemcide resmî kancalar — Kanca karar matrisi), Trail CLI + tek köprü `trail` (`oku`, `kontrol`, `not`, `harita`, `ara`, `hepsi`, `sembol`, `cagri`; sıcak süreç içi + CLI yedek; ayrı `trail mcp` girdisi kaldırıldı), ripwire CLI + köprü `ripwire` (değişiklik/kalite kapıları; `kod_ara` yalnız Trail yoksa yedek; Windows'ta kanca yok; `ripwire-*` becerileri iş akışı referansıdır, komutlar köprü eylemlerine eşlenir). Çakışma skill ile değil, tek yüzey ve rol tablosuyla çözülür; ZCode kancaları Kanca karar matrisiyle çözülür.

## Çakışma kuralları

1. Aynı olayda birden çok kanca bulunabilir; her kanca farklı bir koşula karar verir (Kanca karar matrisi). Aynı koşula iki kanca karar veriyorsa öncelik sırası yazılır ve düşük önceliğinkinin koşulu daraltılır ya da kaldırılır. Matris dışı kanca kurulmaz.
2. Aynı kanıt için iki araç cevap verebiliyorsa rol tablosu geçerlidir; ikinci çağrı yapılmaz. Sınır: kod haritası/çağrı zinciri Trail, etki/testler ripwire, kesin sembol/tip/düzenleme Serena; silme kararı önce `ripwire silme_kontrol`, uygulama Serena `safe_delete_symbol`.
3. Kurulumcu config'i idempotent yazar, doğrular; kalıntı bırakırsa geri alır.
4. Sağlık sessiz kalamaz: kopuk MCP, ölü süreç ve port çakışması raporda görünür.
5. Tarayıcı işinde ZCode `browser-use`/`computer-use` becerileri ve ham `agent-browser`/`chrome-devtools` çağrılmaz; ilk çağrıdan önce eşleşen tarayıcı becerisi (`agent-browser` / `chrome-devtools-cli`) yüklenir, günlük akış snapshot-önceliklidir ve yalnız `tarayici.mjs ab`/`cd` kullanılır; kurulu becerilerdeki `agents-tr:uyarlama` bloğu bağlayıcıdır.
6. Web araştırması context7 → fastsh `fetch` → tarayıcı sarmalayıcısı `ab` sırasıyla yürütülür; platformun yerleşik ücretli web araması kullanılmaz (OpenCode yapılandırmasında `websearch: false`), 402/sağlayıcı yok hatası tarayıcıyı atlamak için gerekçe değildir.

## Araç yüzeyi ve taşıyıcı

- `01-yuklenecekler/` kataloğundaki çekirdek MCP sunucuları (`context7`, `yerel-araclar`, `serena`, `context-mode`) tüm kurulu ajanlarda, Windows'ta ayrıca `fastsh` **sürekli aktiftir**; görev bazlı MCP açma/kapama yoktur; `trail` ayrı MCP sunucusu olarak değil `yerel-araclar` köprüsünde çalışır. Tarayıcı katmanı CLI sarmalayıcıları (`tarayici.mjs ab` / `cd`) global CLI olarak 0 bağlam taşır ve MCP girdisi yoktur. `02-opsiyoneller/` kataloğundaki MCP'ler (`docling`, `officecli`) kurulum planında üç seçenekle (hepsini kur / hiçbirini kurma / seçimli kur) sunulur; seçilenler çekirdek sunucularla aynı kuralla **global ve sürekli etkin** olur, seçilmeyen hiç kurulmaz.
- **MCP araç yükleme modu:** sürekli aktif, sunucunun bağlı ve etkin olmasıdır; araçlar pasife alınmaz. Platform yerel ertelemeyi destekliyorsa (Antigravity lazy, OpenCode Code Mode, DSH `toolLoading: on-demand`; ZCode `ToolSearch` — 2026-12-20 canlı oturumda MCP araç şemaları ertelenmiş listelendi, çağrıdan önce araç aramasıyla yüklendi) şema her istekte gönderilmez; ertelenen şema çağrıdan önce araç aramasıyla yüklenir. `eager: true`, `codemode: false` ve `toolLoading: eager` yalnız küçük/sık araçta bilinçli istisnadır; ağır sunucularda kullanılmaz. Doğrulanmış matris: [platformlar.md](../platformlar.md).
- `03`, `05`–`13` proje dizinleri kurulum/güncelleme kapsamı dışındadır ve global ajan yapılandırmasına yazılmaz; yalnızca kullanıcı bir bölümün linkini yapıştırıp ayrıca komut verdiğinde yalnız o bölümün araçları ilgili projede kurulur.
- Ölçüm: `node araclar/dogrula.mjs --cevre` her platformun etkin ve kapalı sunucularını listeler; sürümsüz paket, yinelenen sunucu, köprü kopyası hash'i, anayasa boyutu, sunucu başına izinli `--agent` değeri ve ağır sunucularda `eager`/`codemode: false`/`toolLoading` yükleme modu denetlenir. `--canli` çekirdek MCP'leri (`yerel-araclar`, `context-mode`, `serena`) el sıkışmayla dener; `--sema` etkin stdio sunucularının araç sayısını ve şema baytını ölçer; `--json` makine okunur rapor verir.
- Beceri yüzeyi: her platform yalnız tek beceri dizini okur ([KURULUM.md](../KURULUM.md) §0, 10); `dogrula --cevre` her beceri kökünün sayısını ve yinelenen adları listeler.
- Yerel araç köprüsü tek yüzeydir: 3 kaba araç (`yerel_durum`, `ripwire`, `trail` — `trail`: `oku`, `kontrol`, `not`, `harita`, `ara`, `hepsi`, `sembol`, `cagri`; sıcak süreç içi grafik + otomatik CLI yedek); ayrı `trail mcp` girdisi kaldırılmıştır (3 platformda tek yüzey); code-mode modülü (`araclar.mjs`) katalog maliyeti taşımaz.
- Talimatın tek kaynağı `01-yuklenecekler/arac-talimati.md`'dir: İngilizce bölüm her platformda kural dosyasına yazılan `agents-tr:tools` bloğunun (araç sırası ve Code Mode notları), Türkçe bölüm ZCode ve Antigravity'deki köprü `--talimat` kancasının kısa yönlendirme metninin kaynağıdır; kurulumda `~/.agents/agents-tr/yerel/arac-talimati.md` kopyası bayt eşit alınır ve `dogrula --cevre` hash denetler. DSH 0.1.2-rc.1'de şemalar tam gönderilir; 0.3.0-rc.2+ sürümde `toolLoading: on-demand` ile araç başına katalog satırı görünür ve şema `load_tools` ile gelir. ZCode MCP araç şemalarını oturumda erteler (2026-12-20 canlı oturumda doğrulandı) ve şema çağrıdan önce araç aramasıyla yüklenir; talimat ve ≤ 2 KB aktif öğrenme özeti ZCode (`startup|resume|fork|clear|compact`) ve Antigravity (`SessionStart`, `injectSteps`) kancalarıyla modele ulaşır; OpenCode'da talimat enjeksiyon kancası kurulmaz.
