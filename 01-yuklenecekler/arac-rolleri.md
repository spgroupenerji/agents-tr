---
description: "Araç rolleri ve sahipliği: rol başına tek sahip, olay ve depo sahipliği, kaynak bütçesi, bellek kuralları, çakışma kuralları ve yüzey bütçesi."
version: "v202612060315"
---

# Araç Rolleri ve Sahiplik

Tek sahip: aynı sorunun, aynı verinin ve aynı olayın tek aracı olur. İkinci araç yalnız gözlemci kalır; aynı soruya iki araç çağrılmaz.

## Roller

| Rol | Sahip | Benzersiz kanıt | Sınır |
| --- | --- | --- | --- |
| Doküman gerçeği | context7 | Kullanılan sürümün resmî dokümanı (`query-docs` `version` parametresiyle) | Sürümsüz "en yeni" bilgi kanıt sayılmaz |
| Dosya keşfi ve kalite kapısı | ripwire | Görev için doğru dosyalar (`--for`), etki alanı, test seçimi, `--edit-check` / `--quality-delta` / `--test-gate` | Yalnız CLI + beceri + yerel araç köprüsü yüzeyi (`ripwire` aracı); hook yok |
| Sembol grafiği ve öğrenme | Trail-Code | Çağrı grafiği (`trail callers`, `trail_trace_calls`), dosya API yüzeyi, depo haritası, learnings, `trail check` | Hook yok; `trail blast` kullanılmaz (etki alanı ripwire'ın); ajan yüzeyi yerel araç köprüsü (`trail` aracı) |
| Sembol ve düzenleme | serena | LSP referansı, güvenli düzenleme, yeniden adlandırma | **Görev aracı** (`kod-gorev`, pasif): yalnız sembol/LSP işinde açılır; ZCode'da REPL yüzeyi nedeniyle varsayılan çağrı değildir; Windows'ta PHP referansı ripwire/grep ile çapraz doğrulanır |
| Bağlam sıkıştırma | context-mode | Büyük çıktıyı bağlam dışına taşır | Yalnız büyük dış çıktı/log için; sık kullanım hedefi değildir; Code Mode çıktısı özet olabilir — sayı, hash ve tam liste Bash ile teyit edilir |
| Bellek (karar) | Trail learnings | Koda bağlı karar, çürütülen alternatif, dikkat noktası | `docs/` serbest nottur; kanıt sayılmaz |
| Tarayıcı denetim | chrome-devtools (`sarmala.mjs`) | DOM/CSS/ağ/konsol/performans denetimi ve görsel doğrulama; görev aracı, her platformda kapalı, tarayıcı görevinde `ac tarayici` ile açılır; ilk araç çağrısında tembel başlatılır | Yalnız ayrılan Chrome'un kendi profili; kişisel Chrome'a dokunulmaz; kira sahibi `ajan-pid`, çıkışta kira bırakılır, başka kiracı varken sahipsiz kapatma reddedilir |
| Tarayıcı eylem desteği | jev-ultrafast (`jev` + `browser-harness`) | `chrome-devtools` için destekleyici hızlı tıklama/yazma/form otomasyonu | Chrome DevTools destek görevinde kullanılır; yalnız `BU_CDP_URL` ile denetçinin açtığı örneğe bağlanır; `browser-harness-mcp` MCP olarak kaydedilmez; gizli veri içeren sayfada kullanılmaz |

## Olay sahipliği (hook)

| Olay | Sahip | Kural |
| --- | --- | --- |
| SessionStart | yerel araç köprüsü (`--talimat`; yalnız ZCode) | ZCode araç şemalarını erteler ve MCP `instructions`'ı modele iletmez (2026-12-02 oturum ölçümü); köprünün talimatı kancayla taşınır. Eklenti kancalarına dokunulmaz; ripwire, Trail-Code ve context-mode'un SessionStart kancası kaldırılır |
| UserPromptSubmit, PreToolUse, PostToolUse | çekirdek araçlarda yok | ripwire, Trail-Code ve context-mode hook'suz çalışır; ikinci bir hook kurulursa kaldırılır |
| Stop | kapanış denetçisi (`araclar/kapanis-denetle.mjs`; yalnız Antigravity) | Son `PLANNER_RESPONSE`'u §2.8 biçimine göre denetler; `executionNum` ≥ 10 olan karmaşık kapanışta uymayan raporu bir kez geri iter; `continuationActive` ve basit yanıt durdurulmaz. Diğer platformlarda taşıyıcı doğrulanmadı |

İşlevi hook'a bağlı olan görev araçları (ör. plannotator'ın plan çıkış hook'u) kendi olaylarını kurulumunda belirtir ve yalnız etkin platforma kurulur.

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
- serena, context-mode ve Trail-Code MCP sunucuları ajan oturumuyla başlar, oturumla biter (stdio).
- Tarayıcı tek paylaşımlı örnek olarak çalışır ve denetçi tarafından yönetilir; ayrı örnek yalnız `--ayri` ile açılır. Ayrılan Chrome 9222–9228 aralığını kullanır, köprüler ajan başına sabit aralıktadır (DSH 9232–9235, ZCode 9236–9239, Antigravity 9240–9243, OpenCode 9244–9247; MCP girdisinde `env.TARAYICI_AJAN`). Eşzamanlı ajanlar aynı profili paylaşır; her ajan yalnız kendi `new_page` ile açtığı sayfada (`pageId`) çalışır, başka sayfaya dokunmaz; kullanıcının elle açtığı örnek kapatılmaz.
- Görev araçları kapalıyken hiçbir süreç tüketmez.

## Ölçüm

- `araclar/olcum.mjs` platform oturum kayıtlarını **salt okunur** okur: ZCode `db.sqlite`, OpenCode `opencode.db`, Antigravity konuşma DB'leri (kısmi) ve dört platformun ortak köprü JSONL kaydı. Mesaj içeriği okunmaz; yalnız çağrı, hata, bayt ve token toplamı raporlanır.
- Ajan döngüsünde çağrılmaz; haftalık ya da CI'da çalışır. Eşikler ölçümle belirlenir: Edit hata oranı, Bash okuma payı, ≥100 istekli turn, zirve bağlam, compaction.
- Kapanış: `--kapanis` son oturumun **Araç | Çağrı | Tespit** tablosunu (satır başına bir araç; tespitte hata, Bash okuma/arama payı; köprü kaçırması yalnız kod dosyası düzenlendiyse) ve altında tek satır toplamı (araç çağrısı, turn, model isteği, token/cache, compaction) verir; köprü, Bash okuma/arama ve uzun tur sapma uyarılarını yazar. Çıktı, kapanış raporunun **1. maddesine** (Nasıl geldim?) kaynak olur; "Ters giden" buradaki uyarıları kullanır.
- Köprü her `ripwire`/`trail` çağrısını `~/.agents/agents-tr/kullanim/yerel-araclar.jsonl` dosyasına yazar; dört platformda ortak kayıttır.
- Kapanış denetçisi her kararı `~/.agents/agents-tr/kullanim/kapanis-denetle.jsonl` dosyasına üst veri olarak yazar (oturum, `executionNum`, karar, neden, satır; rapor metni yazılmaz). Antigravity Stop kancası `~/.gemini/config/hooks.json` içindedir; ZCode, OpenCode ve DSH'de kapanış taşıyıcısı yoktur.

## Bellek kuralları

1. Kaydedilen anlar: kullanıcı ajanı düzelttiğinde; bir yol denendi ve elendiğinde; yeniden keşfedilmesi zahmetli bir karar verildiğinde. Ajan `trail note --title "<karar>"` yazar (metin stdin'de; **Decided**, **Tried and ruled out**, **Watch out** bölümleriyle).
2. Learning kısa özettir: konuşma dökümü ve gizli bilgi yazılmaz.
3. "Böyle karar verilmişti" iddiası yalnız learning ile kanıtlanır; ham oturum geçmişi ve serbest not kanıt sayılmaz.
4. Commit'ten önce `trail check` çalıştırılır; çakışmada karar düzeltilir ya da commit mesajında gerekçesi yazılır.
5. Aynı bilgi iki yere elle kopyalanmaz. Ayrıntı: [hafiza-politikasi.md](hafiza-politikasi.md).

## Yüzey önceliği ve beceri paketi

1. **Çalıştırılabilir yüzey önce:** aracın npm/uv/pipx/ikili/MCP biçimi varsa kullanıcı düzeyinde bir kez kurulur (`%APPDATA%\npm`, `~/.local/bin`, `~/.agents/agents-tr`); platforma yalnız MCP girdisi, eklenti kaydı ve kanca yapılandırması yazılır. Aynı araç için ikinci bir çalıştırılabilir yüzey (ayrı MCP, hook, kopya) açılmaz.
2. **Skill sınırı:** skill, çalıştırılabilir yüzeyi olmayan ya da MCP/CLI'ın taşımadığı iş akışı bilgisini taşıyan araç içindir; MCP/CLI'ı saran skill kurulmaz. Skill yalnız kanonik `~/.agents/skills` köküne kurulur.
3. **Beceri paketi:** etkin olmayan harici beceri setleri `~/.agents/skills-packs/<paket>/` altında tutulur; etkin köke yalnız seçili beceriler kopyalanır. ripwire paketi: etkin `ripwire-quality-bar` ve `ripwire-change-check`; diğer 15 beceri `~/.agents/skills-packs/ripwire/` altında.
4. **Trail/ripwire/serena:** serena MCP (sembol/düzenleme), Trail CLI + köprü `trail` (çağrı grafiği/learnings), ripwire CLI + köprü `ripwire` (dosya keşfi/etki/test kapısı). Hook yok; çakışma skill ile değil, tek yüzey ve rol tablosuyla çözülür. Zorunlu skill senaryosu yoktur.

## Çakışma kuralları

1. Aynı olayda iki hook varsa biri kaldırılır; ZCode eklenti kancaları ve köprünün `--talimat` talimat kancası bu sayıya girmez.
2. Aynı soruya iki araç cevap verebiliyorsa rol tablosu geçerlidir; ikinci çağrı yapılmaz.
3. Kurulumcu config'e yazmadan önce yedek alır, idempotent yazar, doğrular; kalıntı bırakırsa geri alır.
4. Sağlık sessiz kalamaz: kopuk MCP, ölü süreç ve port çakışması raporda görünür.

## Araç yüzeyi bütçesi

- Yüzey ölçütü şemanın boyutudur, araç sayısı değil (2026-11-29 ölçümü). Eski açık setin (çekirdek + ofis) tam şeması ≈ 77 KB (chrome-devtools 32 KB, docling 23 KB, context-mode 7 KB, context7 5 KB, serena 5 KB, officecli 5 KB; Trail-Code 6 araç), ad listesi ≈ 2,5 KB (≈ 650 token). Yeni varsayılan yalnız context7 + köprü olduğundan görev MCP'leri kapalıdır.
- Görsel/veri grubu görev aracıdır ve her platformda kapalı yazılır; görev anında açılır: inkscape 8 araç 14 KB, blender 10 araç 19 KB, geo-mcp 12 araç 9 KB, mcp-gsc 21 araç 20 KB (tam şema ≈ 62 KB, ad listesi ≈ 3 KB ≈ 760 token, süreç belleği ≈ 450 MB).
- Şemaları her istekte tam gönderen platformda (DSH 0.1.2-rc.1; `toolLoading: on-demand` alanı bu sürümde yok) varsayılan set ortak paydadır: `context7` + `yerel-araclar`. Chrome, serena, context-mode ve ofis görev anında `ac` ile açılır; diğer platformlarda kategori varsayılanı geçerlidir.
- Yalnız görev anında açılır: Craft Anything (320 araç), görsel/veri grubu (inkscape, blender, geo-mcp, mcp-gsc); jev-ultrafast chrome-devtools destek görevinde kullanılır.
- Eklenti pazarları bu bütçenin dışındadır; kodlama profilinde video, masaüstü ve tasarım eklentileri kapalı tutulur.
- Ölçüm: `node araclar/dogrula.mjs --cevre` her platformun etkin ve kapalı sunucularını listeler; sürümsüz paket ve yinelenen sunucu hatadır; köprü kopyası hash'i, anayasa boyutu ve sunucu başına izinli `--agent` değeri de denetlenir. `--canli` çekirdek MCP'leri (`yerel-araclar`, `context-mode`, `serena`) el sıkışmayla dener; `--json` makine okunur rapor verir.
- Beceri yüzeyi: her platform yalnız tek beceri dizini okur ([KURULUM.md](../KURULUM.md) §0, 11); `dogrula --cevre` her beceri kökünün sayısını ve yinelenen adları listeler.
- Yerel araç köprüsü tek yüzeydir: 3 kaba araç (`yerel_durum`, `ripwire`, `trail`) ≈ 3 KB şema; ripwire ve Trail'in ayrı MCP girdileri kaldırıldı; code-mode modülü (`araclar.mjs`) katalog maliyeti taşımaz.
- Tetikleyici tek kaynak köprü talimatıdır (`TALIMAT`): şemayı tam gönderen platformda (DSH) MCP `instructions` ve araç açıklamaları görünür; ZCode'da şemalar ertelenir ve `instructions` iletilmez, talimat `SessionStart` kancasıyla (`--talimat`, `hooks.enabled: true`) modele ulaşır; Antigravity ve OpenCode'da taşıyıcı doğrulanmalı.
