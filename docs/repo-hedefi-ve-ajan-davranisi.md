---
description: "Reponun hedefi ve ajan davranışı — açıklama: kullanıcı README'deki hazır kurulum promptunu verdiğinde ajan neye kavuşur; ajanı ulaştırmaya çalıştığımız hedefler; her hedefe hangi araçla, neden o araçla ve nasıl ulaşıldığı; araçların birlikte çalışma sınırları; kurulum bilgi yolu; kapanan karışıklıklar ve açık borçlar. Kaynak değil, açıklamadır; ajanların okuduğu bir kural dosyası değildir."
version: "v202612201842"
---

# Reponun Hedefi ve Ajan Davranışı — Açıklama

> **Bu dosya neyi ifade eder:** kullanıcı `README.md`'deki hazır kurulum promptunu ("Aşağıdaki repoyu KURULUM.md protokolüne göre global kur: …") bir ajana verdiğinde o ajan neye kavuşur (kurulum varsayılan olarak yalnız o ajanın platformuna yapılır; `KURULUM.md` §0); **ajanı ulaştırmaya çalıştığımız hedefler** nelerdir; her hedefe **hangi araçla, neden o araçla ve nasıl** ulaşıldığı; araçların birbirini engellemeden çalışma sınırları; kurulum bilgi yolu ve açık borçlar.
> **Kaynak değil, açıklamadır.** Bunları repo yapar ya da yapması hedeflenir (bkz. Bölüm 3, Durum sütunu): ajanın kuralları ana kural dosyasında, araç sırası blokunda, kancalarda ve kurulum protokolünde yaşar. Görev başındaki ajan bu dosyayı okumaz; buradaki hiçbir cümle kural dosyasına yazılmaz.
> **Terim:** "repo" denir, "depo" denmez; tanımı [ilkeler belgesinin](repo-ilkeleri.md) Terim satırı verir.
> **Durum:** yürürlükte — son gözden geçirme 2026-12-20. `docs/` damga denetimi dışındadır; `README.md` katalog satırı ve sürüm damgası elle eşitlenir. H numaraları hedef kimliğidir; araç çağrı sırası `01-yuklenecekler/arac-talimati.md`'dedir.

## 1. Reponun hedefi

Bu repo, ZCode, Antigravity ve OpenCode'da çalışan ajanların (1) uymak zorunda olduğu **ana kural dosyasını** ve (2) **kullanacağı araçları** — hangi soruda hangi araç, hangi sırada, makinede nasıl kurulmuş — tek kaynaktan sağlar; böylece ajan her makinede ve her projede **aynı şekilde, en yüksek verimle ve en yüksek kararlılıkla** çalışır.

**En iyi sonucu alacağımız yapıya ulaşmak:** Bu reponun nihai hedefi özelliklerin çokluğu değil; her aracın rol başına tek sahip olduğu, sık ve alternatifsiz yolların araca kodlandığı, bağlamı şişiren ikinci yüzeylerin açılmadığı, eksiklerin ölçüm ve kanıtla kapatıldığı, ajanın hedef–kritik sınır–doğrulama ölçütüyle kendi en iyi aracını ve kombinasyonunu seçtiği yapıdır. Her değişiklik bu yapıya yaklaştırıp yaklaştırmadığıyla değerlendirilir.

**Kapsam gerçeği:** Ürün matrisi ([platformlar.md](../platformlar.md)) 10 platformu belgeler; otomatik yapılandırma yazıcıları (`araclar/mcp-tarifleri.mjs`, `araclar/ajan-yaz.mjs`) ZCode, Antigravity ve OpenCode'u doğrudan yazar, `araclar/proje-kur.mjs` proje katalogları bağlamında DSH'yi kapsar; DSH global MCP girdisi protokolle elle yazılır. Diğer platform satırları `doğrulanmalı`/elle kurulum referansıdır; `araclar/dogrula.mjs --cevre` tüm 10 platformu okur. Bu açıklamanın canlı doğrulanmış odağı üç platformdur; matristeki diğer satırlar ve VS Code (Copilot) referans olarak durur, otomatik yazıcı kapsamı dışındadır.

Sürekli aktif çekirdek: `context7`, Trail-Code (`trail mcp`), context-mode, Serena, ripwire; Windows'ta ayrıca fastsh; tüm platformlarda sürekli etkin tarayıcı denetimi (`chrome-devtools` + `tarayıcı/`). Yerel araç köprüsü ripwire'ın tek ajan yüzeyini ve Trail'in öğrenme yüzeyini taşır. Ayrıntı: [README — Hedef ve Birleşim](../README.md#hedef-ve-birleşim), [araç rolleri](../01-yuklenecekler/arac-rolleri.md).

Dayanak: sahip tanımı (2026-12-19) "ajanlarda kullanılan ana kural dosyası ve ajanların kullanacağı araçların nasıl olacağını şekillendiriyoruz"; çözdüğü sorun: ajan başına ve makine başına farklı, eksik ya da çakışan kurulum; aynı kuralın farklı yerlerde farklı yazılması; "kuruldu" raporuna rağmen çalışmayan araç.

## 2. Prompt verildiğinde ajan neye kavuşur

Kurulumu yapan ajan `KURULUM.md` protokolünü uygular. İş bitince çalışan ajan şunları kullanır hâle gelir:

| Kazanım | Ne sağlar | Hangi hedefte | Reponun neresinde yaşar |
| --- | --- | --- | --- |
| Ana kural dosyası | doğru, güvenli, kanıtlı davranışın ölçütleri; öncelik sırası; onay sınırları | H-01, H-08 | her ajanın global kural dosyası: `AGENTS-en.md` (`AGENTS-tr.md`'nin birebir çevirisi) baytlarıyla başlar, ardından yönetilen bloklar gelir |
| Araç sırası | hangi soruda hangi aracın önce çağrılacağı — tek kaynak | H-02…H-08 | `01-yuklenecekler/arac-talimati.md`: ortak çekirdek İngilizce kural bloku olarak tüm platformlara; ZCode'da ayrıca köprü `--talimat` kancasıyla canlı blok |
| Araçlar | her araç upstream'inin önerdiği kurulumla: MCP girdisi, resmî kanca, beceri; zaman aşımı ve platform biçimleri tek tariften | H-02…H-07, H-09 | `01-yuklenecekler/envanter.md`, `platformlar.md`, `araclar/mcp-tarifleri.mjs` |
| Yerel araç köprüsü | "araç var mı" kanıtını tek çağrıyla verir; ripwire'ın tek ajan yüzeyi ve Trail öğrenmesinin (`trail` yalnız `not`/`kontrol`) yüzeyi | H-04, H-07, H-08 | `araclar/yerel/` |
| Doğrulayıcı, temizleyici ve ölçüm | "kuruldu"nun ölçülmesi; atık temizliği; kaldırma listesi; kapanış ölçümü | H-10 | `araclar/dogrula.mjs`, `araclar/temizle.mjs`, `araclar/olcum.mjs` |
| İsteğe bağlı katman | opsiyonel paketler, proje katalogları, CLI alt ajanları (yalnız kullanıcı isterse) | H-11, H-12 | `02-opsiyoneller/`, `03` ve `05`–`12`, `04-cli-alt-ajanlar/` |
| İnsan referansı | resmî doküman bağlantıları; kurulmaz, yalnız kurulumda bağlantı bulmak için | H-01, H-02 | `15-dokumantasyon/` |

## 3. Ajanı ulaştırmak istediğimiz hedefler ve araçların gerekçesi

Her satır bir hedefi, onun için seçilen aracı, seçim gerekçesini, kullanılış biçimini ve güncel durumu anlatır. Ortak amaç, ajanın bu araçların alışılmış birkaç çağrısıyla yetinmeyip tüm işlevsel yetenekleriyle kendini üst seviyeye taşımasıdır ([ilkeler](repo-ilkeleri.md), İ-04). "Nasıl kullanır" sütunu kullanılış biçiminin özetidir; kuralın kendisi ürün tarafında yaşar (araç sırası bloku, `KURULUM.md`). Araç değişince yalnız "Araç" sütunu eskir; hedef ve gerekçesi kalır. Aynı hedefe giden ikinci bir yüzey açılmaması repoyu geliştirenin kuralıdır, ajanın değil ([ilkeler](repo-ilkeleri.md), İ-03).

| No | Hedef — ajan ne olmalı | Araç | Neden bu araç | Nasıl kullanır (özet; kural ürün tarafında) | Durum |
| --- | --- | --- | --- | --- | --- |
| H-01 | Doğru, güvenli ve kanıtlı davranır; "en mükemmel" gerekçesiyle bu sıra bozulmaz | ana kural dosyası (anayasa) | öncelik sırası tek yerde durur: doğruluk > güvenlik > kanıt > kararlılık > performans > token | kanıtsız iddia etmez; onay gereken işte durur ve sorar | tamam |
| H-02 | Uydurmaz: doğrusu kullanılan sürümün dokümanından gelir; ama öğrenme sınırlıdır, özetlenir, kaydedilir; bağlam gereksiz şişmez | sürüm duyarlı doküman aracı (bugün context7) | model bilgisi eskir; sürümüyle doğrulanan doküman güvenilir tek kaynak | kullanılan sürümü sorguya geçirir; yalnız gerekli bölüme bakar; öğrendiğini özetler ve kaydeder; aynı konuyu yeniden sorgulamaz | kural tamam; canlı kullanım kapanış ölçümüyle izlenir |
| H-03 | Repoya yöneldiği yerden bakar: harita, kod arama, dosya API yüzeyi, çağrı zinciri — grep'ten ve dosya açmadan önce | kod aracı (Trail; resmî `trail mcp`, 6 araç) | yapı ve ilişkiyi grafikten verir; elle tarama bağlamı yakar ve yerini şaşırtır | yeni repoda önce harita; dosya açmadan önce kod arama ve tüm eşleşmeler (`trail_find_code`/`trail_find_all`); dosya arayüzü (`trail_file_api`); derin çağrı zincirinde izleme; MCP grafiği sorgudan önce otomatik tazeler | makinede tamam; yalnız Trail indeksli repoda ve çalışma dizini repo köküyken görünür; bu repoda `trail init` yasak → 0 araç (2026-12-19) |
| H-04 | Cerrahi değişiklik: doğru dosyalar, dar etki alanı, seçili testler, commit öncesi kalite kapısı | değişiklik kapsamı aracı (ripwire: CLI + 16 beceri + köprü `ripwire` aracı) | değişikliği etkilenen yerlerle sınırlar; "nereden başlamalı"yı grafik yanıtlar | değişiklik öncesi kod arama; etki alanı; test seçimi; düzenleme sonrası sözleşme (`duzen_kontrol`); commit/PR öncesi test kapısı (`kapi`) ve kalite farkı (`kalite_kapi`); silme öncesi `silme_kontrol`; `ripwire-*` becerileri iş akışını anlatır, komutlar köprü eylemine eşlenir; ayrı MCP sunucusu yok, Windows'ta kanca yok | makinede tamam; köprü eylemleri 8 (2026-12-20) |
| H-05 | Sembolleri kesin bulur; referansları görür; güvenli yeniden adlandırır ve düzenler | dil sunucusu aracı (Serena) | metin araması sembolün nerede tanımlandığını şaşırtır; dil sunucusu kesin bilir | proje etkinleştirilir; sembol, özet, referans ve sembolik düzenleme; her düzenlemeden hemen sonra `get_diagnostics_for_file`; ZCode'da resmî kancalar; `--duzen-kapisi` Serena'sız kod düzenlemesini yakalar | taze süreçte tamam (`serena project health-check`, 2026-12-19); `.mjs` içeren repoda `.serena/project.yml`'a `typescript` ve `excluded_tools: [onboarding, search_for_pattern]` (bellek araçları korunur) + yeni oturum şartı `KURULUM.md`'de |
| H-06 | Komutları tek kapıdan gider; büyük çıktı bağlamın dışında kalır; sayı ve hash komutla doğrulanır | komut aracı (fastsh; Windows) + bağlam aracı (context-mode) | fastsh kalıcı süreçte gecikmeyi kaldırır; ham çıktı odağı kaybettirir; context-mode ZCode'da resmî kancalarla kurulur; ZCode dışındaki kancasız platformlarda MCP araçları elle çağrılır (otomatik yönlendirme/oturum durumu yok), kanca kurulmaz, yalnız `server.mjs --agent` çalışır | Windows'ta komutlar fastsh `run`, `run_batch`, `session`; Windows dışında çoklu komut `ctx_batch`; sıkıştırma/oturum devamında `ctx_resume`; büyük dosya/rapor/URL için `ctx_index` + `ctx_search`; büyük çıktı fastsh kanalından gelse de context-mode ile işlenir; sayı, hash, tam liste komutla teyit edilir | makinede tamam; context-mode kancaları ZCode'da kurulu (kancasız otomatik yönlendirme yok, MCP elle çalışır); kanca değişiklikleri yeni oturumda yüklenir |
| H-07 | Kararları, elenen yolları ve tuzakları zaman etiketli kaydeder; aynı hatayı ikinci kez araştırmaz | hafıza politikası + kod aracının öğrenme kaydı (Trail learnings; köprü `trail` aracı `not`/`kontrol`) | kayıt koda bağlı ve zaman damgalıysa yeniden bulunur | birim bitince kısa kayıt (`trail note`; `touches` dosya bağlantıları, `replaces` eski kayıt; kişisel için `--personal`); commit öncesi `trail check --json`; `--team`/`--just-me` yalnız `trail init` kapsam bayraklarıdır | köprü kopyası makinede; yazma/kontrol 2026-12-20'de kullanıldı |
| H-08 | Aracı yoksa durur ve onay ister; kendiliğinden zayıf araca düşmez; "araç yok" bahanesi komutla kanıtlıdır | yerel araç köprüsü (`yerel_durum`) + anayasa 4.8 | sessiz düşüş en pahalı hatadır | görev başında yalnız dokunacağı araçları doğrular; `yok` ise durur; düşüşü bildirir, bir sonraki çalışan basamağa iner, öğrenme kaydına yazar | hazırlık işlevi ve yönlendirme tamam; düşüş ilkesi talimatta ve canlı blokta |
| H-09 | Araçlar birlikte çalışır; hiçbiri diğerini engellemez; yönlendiren kancalar ajanı durdurmaz | kanca karar matrisi (`arac-rolleri.md`) | aynı olayda birden çok kanca farklı koşullara karar verebilir | her ret mesajı çalışan bir yönlendirme taşır; uyum yeni oturumda ölçülür; kabul edilmiş sürtünme: fastsh üzerinden `rg`/`cat` Serena `remind`'ine görünmez | matris ve düzen kapısı tamam; düzen kapısı canlı ilk Edit'i reddetti (2026-12-20); yeni oturumda ölçüm sürer |
| H-10 | Ajan her makinede aynı yapıyla çalışır; "kuruldu" raporu işlevin kanıtıdır | yazıcılar, doğrulayıcı, kurulum manifesti, ölçüm | elle kurulum makine başına farklı sonuç verir | kural `KURULUM.md`'dedir; "kuruldu" liste değil işlev çağrısı/günlük kanıtıyla doğrulanır; `olcum --kapanis` kapanış ölçümü verir | yazıcılar/doğrulayıcı tamam; bu makinede 356 test yeşil (2026-12-20); Linux/macOS CI kırılmasının test altyapısı kök nedeni düzeltildi (42/45 makineye bağımlı varsayım) |
| H-11 | *(isteğe bağlı)* İkinci görüş ve paralel iş için makinede kurulu başka kodlama ajanı CLI'lerini kullanır | CLI alt ajanları (`04-cli-alt-ajanlar/`) | bağımsız bir modelin bakışı kör noktaları gösterir | yalnız kurulu ve seçilen CLI için ayrı adlı tanım yazılır; `sor` başsız ve salt okunur çalışır; sonuç ikinci görüş olarak sunulur | uygulandı; bu makinede `agy-alt-ajan` kurulu; `sor agy` 2026-12-20'de çıkış 0 ve ağaç değişmedi (106,8 sn özet; 19,7 sn dosya okuma). Başsız `agy` çalışma dizini dışındaki okumayı otomatik reddeder (`status: SUCCESS`, boş yanıt, `denied_actions: read_file`); `sor` bunu Türkçe hata ve çıkış 4 ile raporlar. |
| H-12 | *(isteğe bağlı)* Proje bazlı araçları yalnız çalıştığı projeye kurar | proje katalogları + `araclar/proje-kur/` + `skills-yukle.mjs` | global kurulmaması gereken araçlar vardır | bölüm linki + açık istek → katalog kaydı/paket; `--kuru-calisma` önizleme; onay; global yapılandırmaya yazılmaz | tamam |

## 4. Araçların birlikte çalışma sınırları

Çakışmalar sonradan değil kurulumdan önce çözülür. Tam rol ve kanca matrisi [01-yuklenecekler/arac-rolleri.md](../01-yuklenecekler/arac-rolleri.md)'dedir; burada yalnız sınır özeti durur:

| Araç | Sınırı |
| --- | --- |
| context7 | Yalnız kullanılan sürümün resmî dokümanı; tek bölüm okunur, özetlenir, kaydedilir; aynı konu için tekrar sorgulanmaz |
| Trail-Code | Ana kod aracı: repo haritası, kod arama (`trail_find_code`/`trail_find_all`), dosya API yüzeyi (`trail_file_api`), çağrı zinciri; MCP sorgudan önce grafiği otomatik tazeler (`trail_check_freshness` yalnız teşhis); yalnız Trail indeksli repoda ve çalışma dizini repo köküyken görünür; `trail blast` kullanılmaz (etki alanı ripwire'ındır); öğrenme yazma/kontrol köprü `trail` aracındadır |
| ripwire | Dosya keşfi, etki alanı, test seçimi, test/kalite/düzenleme/silme kapıları; ajan yüzeyi yalnız köprü `ripwire` aracıdır; `ripwire-*` becerileri iş akışını anlatır, komut örnekleri köprü eylemine eşlenir; ayrı MCP sunucusu açılmaz |
| Serena | Sembol/LSP ve güvenli düzenleme; her düzenlemeden hemen sonra `get_diagnostics_for_file`; kendi MCP süreciyle çalışır, köprünün içine alınmaz; ZCode'da resmî kancalar; taze süreçte dil sunucusu doğrulanır; `.serena/project.yml` `excluded_tools: [onboarding, search_for_pattern]` (bellek araçları korunur); ZCode'da projede 20 / proje dışında 23, Antigravity/OpenCode'da projede 20 / dışında 24 araç |
| context-mode | Yalnız büyük dış çıktı/log ve büyük doküman için; ZCode'da resmî kancalarla çalışır; ZCode dışındaki kancasız platformlarda MCP araçları elle çağrılır (otomatik yönlendirme/oturum durumu yok), kanca kurulmaz, yalnız `server.mjs --agent` kullanılır; `ctx_resume`, `ctx_index` + `ctx_search`, Windows dışında `ctx_batch`; Code Mode çıktısı özet olabilir — sayı, hash, tam liste komutla teyit edilir |
| fastsh | Yalnız Windows 10/11; komutlar `run`, `run_batch`, `session`; kural bloğu ve PreToolUse zorlayıcı kancası `install --with-rules` ile kurulur; büyük çıktısı da context-mode ile işlenir; Windows dışında çoklu komut için context-mode `ctx_batch` |
| Yerel araç köprüsü | `yerel_durum`, `ripwire`, `trail` (yalnız `kontrol`/`not`) — ripwire ve Trail öğrenmesi için tek yüzey; `--talimat` kancası ZCode'a özgü |

**Düşüş ilkesi:** Yapısal bir araç listede yoksa, hata veriyorsa ya da işlev vermiyorsa bu bir düşüştür: tek cümleyle bildirilir, hazırlık kanıtının gösterdiği bir sonraki çalışır basamağa inilir, hata zaman etiketli öğrenme kaydına geçirilir ve kapanış raporunda sapma olarak yazılır. Sessiz düşüş yoktur. Ayrıntı: `01-yuklenecekler/arac-talimati.md`.

## 5. Kurulum bilgi yolu, esneklik ve dış sınırlar

- **Bilgi yolu:** Kurulumda ajan önce kendi platformunun/aracının güncel kurulum becerisine (`skill`) bakar; o yetmezse resmî dokümanı kullanır. Resmî doküman bağlantı kütüphanesi `15-dokumantasyon/` dizinidir: kurulmaz, değiştirilmez, taranmaz; yalnız gereken bağlantıyı bulmak için okunur.
- **Esneklik:** `platformlar.md` ve envanterdeki komutlar donmuş reçete değildir; upstream güncellendikçe ajan güncel kurulum becerisi/resmî belgeyle kurar. Bağlayıcı olan reponun güvenlik, telemetri, mutlak yol, güncel kararlı sürüm ve kapsam sınırlarıdır (`KURULUM.md` §0, §10).
- **Kurulum dışı dizinler:** `03`, `05`–`12` proje katalogları yalnız kullanıcı bölüm linki verip açıkça istediğinde projeye kurulur; `13-denenecekler/` ve `14-alternatifler/` referans havuzlarıdır, kurulmaz; `04-cli-alt-ajanlar/` yalnız kendi kurulum promptu yapıştırılınca eklenir.
- **Kontrol sınırı:** Bizim tasarım alanımız sürekli yüklenen çekirdek araçlar (`01-yuklenecekler/`, köprü, kancalar, tarayıcı) ve kurulum/doğrulama araçlarıdır. Kullanıcının proje bazlı araçları ve proje kuralları bizim kapsamımız dışındadır; yapımız onlarla çakışmaz, global kurulum onlara yazmaz.
- **Aşırı yönlendirme sınırı:** Hedef, kritik sınır ve doğrulama ölçütü verilir; adımlar metne doldurulmaz. Sık ve alternatifsiz yollar araca kodlanır (İ-07); karar gereken yer hafif kural metniyle kalır (İ-10).

## 6. Kapanan karışıklıklar — E-01…E-20 kaydı

2026-12-19/20 çalışmalarında saptanan eski yapıların son durumu; açık karar değildir, karar kaydıdır.

| No | Karar / sonuç |
| --- | --- |
| E-01 | Ürün matrisi 10 platformu taşır; otomatik yazıcılar 3 platformu (ZCode, Antigravity, OpenCode), `proje-kur` proje katalogları bağlamında DSH'yi kapsar (DSH global MCP elle yazılır); diğer satırlar doğrulanmalı/elle kurulum referansıdır. Silme yapılmadı; kapsam gerçeği belgelendi. |
| E-02 | Yerel köprüdeki `trail` yalnız öğrenme yüzeyidir (`not`, `kontrol`); ana sorgu yüzeyi resmî `trail mcp`'dir. |
| E-03 | Kanca karar matrisi kuruldu; matris dışı kanca kurulmaz; kanca değişiklikleri yeni oturumda yüklenir. |
| E-04 | Proje kurulumu `trail init --agents <kimlikler>` upstream varsayılanıyladır; geçerli kimlikler `agents, adal, cursor, gemini, grok, hermes, pi, antigravity, copilot, kiro, windsurf, claude` (`opencode`/`codex` → `agents`; `zcode` yoktur, çıkış 1). Antigravity bölüm + global MCP + beceri, `agents`/`opencode` yalnız `AGENTS.md` bölümü; ZCode'da bölüm `--agents agents --no-mcp` ile. `--team`/`--just-me` `trail init` kapsam bayraklarıdır; `trail note --personal` kişisel öğrenmedir, `trail check` yalnız `--base`/`--json` alır. |
| E-05 | ZCode MCP araç şemalarını oturumda erteler (2026-12-20 canlı); şema çağrıdan önce araç aramasıyla yüklenir; `--duzen-kapisi` ripwire/trail/context-mode MCP çağrılarını da sayar. |
| E-06 | Zaman aşımı değerleri tek kaynaktan gelir (`araclar/mcp-tarifleri.mjs` `ZAMAN_ASIMI_SN`); belgelerde tekrar edilmez. |
| E-07 | Yapılandırma yazımı birincil yol `araclar/ajan-yaz.mjs plan|uygula`; elle adım yalnız aracın kapsamadığı platformda ya da araç çalışmadığında yedektir. |
| E-08 | Kurulum promptunun tek kaynağı `README.md` "Kurulum komutları"dır; `KURULUM.md` §11 yalnız ona bağlantı verir. |
| E-09 | `docs/agents/` altındaki 3 sahipsiz dosya kaldırıldı (kurulu olmayan beceri kümesine, olmayan `GLOSSARY.md`/`docs/kararlar/` yollarına atıf yapıyordu). |
| E-10 | `AGENTS-tr.md` 23.462/24.000 kod noktası (538 boşluk); yeni kural tercihen boşluktan ya da eşdeğer sıkıştırmayla eklenir; kural yerine araç/hafif metin tercih edilir. |
| E-11 | `arac-talimati.md` ortak çekirdeği Türkçe ve İngilizce aynıdır; Türkçe bölümde ayrıca yalnız ZCode köprüsüne özgü Code Mode notu açık başlıkla durur. |
| E-12 | `llms.txt`/`llms-full.txt` güncel kaynak belgelerden üretilir; `dogrula` ve `llms-uret --denetle` ile denetlenir. |
| E-13 | Doğrulama: `KURULUM.md` Aşama 5 ölçüt tablosu + yeni oturumda ajan içi doğrulama + `olcum.mjs --kapanis`. |
| E-14 | VS Code (Copilot) matriste doğrulanmalı/referans satırıdır; otomatik yazıcı kapsamı dışındadır; silinmedi. |
| E-15 | Belgelerde terim "repo"dur; "depo" metinlerden temizlendi (kod tanımlayıcıları ve test değişken adları hariç). |
| E-16 | Bölüm numaraları kaydırıldı (05–15 güncel); başlıklar ve bağlantılar hizalı; iki basamaklı dizin biçimi denetlenir. |
| E-17 | `04-cli-alt-ajanlar/` opsiyonel paketi uygulandı; yalnız kurulu ve seçilen CLI için ayrı adlı tanım yazar; bu makinede `agy-alt-ajan` kurulu ve `sor agy` denemesi 2026-12-20'de çıkış 0, ağaç değişmedi. |
| E-18 | Kurulum ajanının davranış sözleşmesi tablosu bu açıklama belgesinden kaldırıldı; kurallar `KURULUM.md`'dedir. |
| E-19 | 2026-12-20 öneri doğrulama turu: ripwire köprüsü `duzen_kontrol`, `kalite_kapi`, `silme_kontrol` eylemleriyle genişletildi (`--edit-check`, `--quality-delta`, `--safe-delete`; bayrak desteği `ripwire --help` ile denetlenir ve desteklemeyen sürümde net hata verir); `--doctor` kurulum doğrulamasına, `--scan-skills` beceri kopya öncesi taramasına eklendi. `trail note` köprüsü `touches`/`replaces` alır; `trail_find_all` ve `trail_file_api` talimata alındı; MCP grafiği otomatik tazelediği için `trail_check_freshness` zorunlu adım değildir (yalnız sapma teşhisi). |
| E-20 | 2026-12-20: context-mode `ctx_resume` ve `ctx_index` talimata açık kural olarak alındı; `ctx_batch` Windows dışında (fastsh yok) çoklu komut yüzeyi. Serena `.serena/project.yml` `excluded_tools: [onboarding, search_for_pattern]` ile proje içi araç yüzeyi ZCode ve Antigravity/OpenCode'da 20'ye hizalandı (canlı MCP el sıkışması; altı bellek aracı kullanıldığı için korunur). `ripwire-*` becerileri iş akışı referansıdır, komut örnekleri köprü eylemine eşlenir. context7 `diff-code`/`code-tools` gerekçesi harici kütüphane kaynağı ve izole yükseltme profili olarak düzeltildi; `--doc-drift` harici API adları nedeniyle kapı yapılmadı. |

## 7. Açık borçlar

Ayrıntılı açık borç listesi ve dersler [ilkeler belgesi](repo-ilkeleri.md) Bölüm 6'dadır. Beş çekirdek aracın upstream yapı-kullanım denetimi: [arac-yapilari-kullanim-tablosu.md](arac-yapilari-kullanim-tablosu.md). Özet: Linux/macOS CI testlerinin makineye bağımlı varsayımları düzeltildi (2026-12-20; 356 test yeşil); `AGENTS-tr.md` 23.462/24.000 (538 boşluk); alt ajan koşu kaydı sır/ev yolu maskeli, çalışma dizini dışı okuma reddi anlamlı hatayla raporlanır; platform matrisi 10 satır, otomatik yazıcı 3 (DSH global MCP elle; proje-kur DSH proje katalogları). Öneri doğrulama turu: `docs/arac-yapilari-kullanim-tablosu.md` ikinci geçiş notu (E-19, E-20).
