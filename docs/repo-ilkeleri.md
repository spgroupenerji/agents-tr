---
description: "Bu repoyu şekillendirme ilkeleri: katman ayrımı; sahibin ilkeleri; hedef başına dikkat noktaları ve dersler; bilinen tuzaklar; yerel süreç malzemesi ve açık borçlar. Ajanların okuduğu kural dosyası değildir."
version: "v202701010421"
---

# Bu Repoyu Şekillendirme İlkeleri

> **Bu dosya neyi ifade eder:** ajanı hedefe ulaştırmaya çalışırken ([hedef belgesi](repo-hedefi-ve-ajan-davranisi.md), H-01…H-13) **dikkat ettiğimiz noktalar ve çıkardığımız dersler** — kısaca, ki repoyu geliştirirken aynı karmaşa bir daha olmasın.
> **Kim okur:** repoyu revize eden insan ve ajan. **Kim okumaz:** görev başındaki çalışan ajan ve kurulumu yapan ajan — bu dosya hiçbir kural dosyasına yazılmaz ve `llms-full.txt` içeriğine katılmaz.
> **Terim:** *repo* = Git reposu: projenin dosyaları ve değişiklik geçmişi; yerel kopya ve uzak kopya. Belgelerde "repo" denir, "depo" denmez; kod tanımlayıcıları ve test değişken adları bu terim kuralının dışındadır.
> **Durum:** yürürlükte — son gözden geçirme 2027-01-01. Sürümlü `docs/` belgeleri `araclar/dogrula.mjs` damga/katalog/tag denetimine dahildir; yalnız sürümsüz `docs/README.md` kapsam dışıdır.

## 1. Katman ayrımı — hangi belge neyi ifade eder

| Belge | Neyi ifade eder | Kim uyar |
| --- | --- | --- |
| Bu dosya | dikkat noktaları, dersler, sahibin ilkeleri | repoyu revize eden |
| [Hedef belgesi](repo-hedefi-ve-ajan-davranisi.md) | ajan neye kavuşur; hedefler; araçların birlikte çalışma sınırları ve kurulum bilgi yolu — **açıklama, kaynak değil** | repoyu revize eden |
| Ana kural dosyası (`AGENTS-tr.md` → `AGENTS-en.md`) | çalışan ajan görev sırasında nasıl davranır — kuralın kendisi | çalışan ajan |
| Araç sırası ve roller (`01-yuklenecekler/arac-talimati.md`, `arac-rolleri.md`) | hangi soruda hangi araç, hangi sırada; hangi kanca neye karar verir | çalışan ajan |
| Kurulum protokolü (`KURULUM.md`, `platformlar.md`, envanterler) | reponun bir makineye nasıl kurulduğu, doğrulandığı, kaldırıldığı | kurulumu yapan ajan |
| Araçlar (`araclar/`) | sabit yolların hazır kodlanmış hâli | ajanlar (çağırır) |
| [15-dokumantasyon](../15-dokumantasyon/README.md) | resmî doküman bağlantıları — kurulmaz; kurulumda yalnız bağlantı bulmak için başvurulur | kurulumu yapan ajan (gerektiğinde) |

**Ayırt etme testi:** "Bu cümle ajanı doğrudan yönlendirir mi — görev sırasında uyulması istenen bir davranış söyler mi (yap, durur, sorar)?" — **Evet** → ajan kuralı, ürün tarafına yazılır. **Hayır** → burada kalır (sahip ilkesi, dikkat noktası ya da açıklama). Hedefi, gerekçeyi ve aracın kullanılış biçimini üçüncü ağızdan anlatan cümle ile öznesi "biz" olan cümle burada kalır; öznesinin "ajan" olması tek başına ürün sayılmaz. Eylem cümlesi ürüne taşınmadıkça burada emir kipiyle durmaz; burada yalnız kanıt ve ders yazılır.

**Ders (2026-12-19):** katman iki kez karıştı. (1) İ-07 anayasaya yazıldı — ajan için eylem içermeyen cümle her oturuma yüklendi; geri alındı. (2) Hedef belgesine "kurulum ajanının davranış sözleşmesi" tablosu kondu — o kurallar zaten `KURULUM.md`'de yaşar; açıklama belgesine ait değildi; kaldırıldı.

## 2. Sahibin ilkeleri

Kaynak: sahibin 2026-12-19, 2026-12-20, 2026-12-25, 2026-12-26 ve 2026-12-31 anlatımları; özgün metin bu dosyanın Ek A'sındadır (İ-09; 2026-12-20 ekleri; A13, A14, A15, A16 ve A17 özetleri). Her ilke **ne**, **neden**, **nasıl** (bugünkü gerçekleşme; ilke değişmeden değişebilir) biçiminde durur; sahibin anlatımında neden geçmeyen ilkede *Neden* maddesi açılmaz (İ-06). Parantezdeki "hedef:" ilkenin hizmet ettiği hedefleri gösterir ([hedef belgesi](repo-hedefi-ve-ajan-davranisi.md), Bölüm 3).

**İ-01 — Her araç, upstream'inin önerdiği kurulumla ve en güncel kararlı sürümüyle entegre edilir.** (A1; hedef: H-02…H-09)
- *Neden:* "yalnız MCP" resmî parçaları (kural, beceri, kanca) söktü: fastsh kancasız iki oturumda hiç kullanılmadı, Serena'nın kancaları hiç kurulmadı, Trail'in ana sorgusu ajan yüzeyinde yoktu.
- *Nasıl:* bütünleşme matrisi ([platformlar.md](../platformlar.md), [envanter](../01-yuklenecekler/envanter.md)); kurulum yöntemi sırası platformun/aracın güncel kurulum becerisi (`skill`) → resmî doküman; resmî bağlantı kütüphanesi [15-dokumantasyon](../15-dokumantasyon/README.md). Tablo donmuş reçete değildir; upstream değişince güncel resmî belgeye göre kurulur, sürüm ve yöntem raporlanır.

**İ-02 — Ajan başına tek tek kurulum yerine desteklenen ortak noktalar seçilir.** (A2; hedef: H-01, H-10)
- *Neden:* ajan başına elle kurulum N kat iş, N kat hata.
- *Nasıl:* ortak beceri kökü (`~/.agents/skills`); ortak kural dosyası sözleşmesi (aynı anayasa baytları, aynı yönetilen bloklar); tek tarife kaynağı (`araclar/mcp-tarifleri.mjs`). Birden çok marka aynı makinede ortak noktalarla beslenir.

**İ-03 — Ana kod aracı ve destekleyicileri en yüksek verimi veren, bağlamı şişirmeyen kombinasyonda, birbirini engellemeden çalışır.** (A3, A5; hedef: H-03, H-09)
- *Neden:* "engellemesin" eskiden "kanca kurma" diye uygulandı; engel kalkmadı, araçlar kalktı. Çakışan yapılar önceden çözülmezse araç başına ödenen maliyet boşa gider.
- *Nasıl:* kanca karar matrisi — aynı olayda birden çok kanca, her biri farklı koşula karar verir ([arac-rolleri.md](../01-yuklenecekler/arac-rolleri.md)); uyum yeni oturumda ölçülür; aynı soruyu yanıtlayan ikinci araç yüzeyi eklenmez; yerel araç köprüsü ripwire ve Trail öğrenmesi için tek yüzeydir.

**İ-04 — Ajan, araçların alışılmış birkaç çağrısıyla yetinmez; tüm işlevsel yeteneklerini en mantıklı birleşimlerle kullanır. İlke araç adı taşımaz.** (A4; kuralın kendisi ana kural dosyası 4.2'de; hedef: H-02…H-09)
- *Neden:* araç adı taşıyan metin araç güncellenince eskir.
- *Nasıl:* kuralın kendisi ana kural dosyasındadır (4.2); araç adı ve sıra yalnız tek kaynakta durur (`01-yuklenecekler/arac-talimati.md`), oradan kural blokuna ve köprü talimatına akar.

**İ-05 — Doğrusu dokümandan öğrenilir; öğrenme sınırlandırılır, özetlenir, kaydedilir; aynı konu her adımda yeniden sorgulanmaz.** (A6, A7; hedef: H-02)
- *Neden:* hiç bakmamak varsayım demektir; her adımda bakmak bağlamı şişirir, odağı kaybettirir, işin kalitesini düşürür.
- *Nasıl:* ajan tarafı bir **tutumdur**: "İşimi dokümanına göre doğru yaparım; işi uzatacak şeylerden kaçınırım" — kuralda hafif tutulur (2.4, 4.11, 5.2), kodlama sınırına çevrilmez. Bakım tarafında: sürüme duyarlı karar yazılmadan önce ölçülür; değer tarih ve kaynakla yazılır; kanıtsız iddia `doğrulanmalı`dır.

**İ-06 — Hedef her zaman en yüksek kararlılıktır; her yapının en kararlı hâli kullanılır.** (A7; hedef: H-01, H-10)
- *Nasıl:* "en yeni" değil "kararlı ve kanıtlı" (anayasa 1.1 sırası); her değişiklik geri alınabilir (`plan` modu, kaldırma listesi, bellek içi geri alma anlık görüntüsü); kalıcı yedek veya atık dosyası bırakılmaz; yayınlar etiketlidir.

**İ-07 — Her zaman aynı geçen ve alternatifi olmayan yol tek kez araca kodlanır ve ajana hazır verilir; kural metnine yazılmaz. Karar gereken yer ise hafif kural metniyledir; ajan onu kendi düşünür.** (A8, A10; hedef: H-10, H-11)
- *Neden:* sabit adım metne yazılırsa ajan onu her seferinde yeniden uygular; kodlanırsa bir kez yapılır, test edilir, her kurulumda aynı çıkar. Tersinde tutumu kodlama sınırına çevirmek kuralı ve bağlamı gereksiz çoğaltır.
- *Ölçüt:* "Bu yolu her kurulumda, her görevde %100 aynı mı geçeceğiz?" — **Evet** → araç. **Hayır** → hafif kural metni.
- *Bugünkü örnekler:* yapılandırma yazıcıları (`araclar/ajan-yaz.mjs`), temizlik ve kaldırma (`araclar/temizle.mjs`), tarayıcı kısayolu, zaman aşımı tablosu, kurulu CLI'leri başsız sürme (`04-cli-alt-ajanlar/`, uygulandı), yerel araç köprüsü (`araclar/yerel/`).

**İ-08 — Hatalar zaman etiketli yapıda kaydedilir; kod aracının öğrenme kaydında, bizim eklediğimiz çözümler dâhil.** (A9; hedef: H-07)
- *Neden:* aynı hatayı ikinci kez araştırmak en pahalı tekrardır. *Nasıl:* [hafıza-politikası](../01-yuklenecekler/hafiza-politikasi.md); başarısız deneme komutu ve hata bölümüyle kayda geçer.

**İ-09 — Nihai yapı her kurulumda aynı kurulur.** (hedef: H-10; Ek A'da kaynak paragrafı yok)
- *Nasıl:* yazıcılar idempotent; değerler tek kaynaktan; kurulumdan sonra doğrulayıcı çıkış 0; kurulum manifesti (`kurulum.json`) neyin kurulduğunu yazar; kaldırma listesi manifestten türer.

**İ-10 — Ajanı adım adım yönetmeyiz; hedefi, kritik sınırları ve doğrulama ölçütünü veririz.** (A11; hedef: H-01, H-04…H-09)
- *Neden:* çok fazla yol gösterme bağlamı şişirir, ajanın odağını ve performansını düşürür; ajan doğru kombinasyonlarla kendini üst seviyeye taşımayı hedeflemelidir.
- *Nasıl:* ayrıntı üründeki kural bloku ve kurulum protokolündedir; bu açıklama belgeleri kural dosyasına yazılmaz; sık geçen sabit yollar İ-07 ile araca kodlanır, karar gereken yer hafif kural metniyle kalır.

**İ-11 — Kontrolümüz sürekli yüklenen çekirdek araçlardadır; proje bazlı araçlar kullanıcınındır; çakışan yapılar önceden çözülür.** (A12; hedef: H-03, H-09, H-12)
- *Neden:* proje bazlı kurulan araçları ve kullanıcının kendi proje kurallarını biz kontrol edemeyiz; yapımız onlarla çakışmamalı ve birbirinin işini yapan ikinci yüzey açmamalıdır.
- *Nasıl:* rol başına tek sahip; aynı soruya ikinci araç çağrılmaz; yerel köprü ripwire ve Trail öğrenmesi için tek yüzey; proje katalogları global kuruluma girmez, yalnız açık proje isteğiyle kurulur; kurulum bilgi yolu ajanın kendi güncel becerisi → resmî doküman → 15-dokumantasyon bağlantısıdır.

**İ-12 — En iyi sonuç her zaman hedeftir; daha iyi kanıtlanan sonuç neyse yapı, belge, kural ve araçlar ona revize edilir; ödün verilmez, borç bırakılmaz ve her kapanan yayın push edilip kurulu makineye sync edilir.** (A13; hedef: H-01, H-10, H-11)
- *Neden:* "şimdilik yeterli" diye donan yapı sessiz borç biriktirir; daha iyi bir yol kanıtlandığında onu ertelemek veya dokunmamak işi eksik bırakır; kabul edilen sonucun kalıcı olması için yayınlanmış olması gerekir.
- *Nasıl:* her değişiklik "en iyi sonuca yaklaştırıyor mu, borç bırakıyor mu?" sorusuyla değerlendirilir; her açık borç ya aynı işte kapatılır ya da gerekçeli karar kaydına bağlanır; daha iyi yöntem, araç, kanıt veya ölçüm çıkınca ilgili belge, envanter, kural bloku ve testler aynı yayında revize edilir; yayın damga + katalog satırı + release tag ile uzak repoya push edilir ve aynı damgayla `agents-tr sync` ile bu makineye uygulanır; kapanışta kanıt (komut, çıktı, tarih) ve varsa kalan karar açıkça yazılır.

**İ-13 — Yerel düzeltme repoya işlenmeden kapanmaz; aynı kurulum her makinede aynı sonucu verir.** (A14; hedef: H-10, H-11; KALICI kullanıcı kuralı 2027-01-01)
- *Neden:* bir makinede elle yapılan yapılandırma/araç düzeltmesi repo kurulum protokolüne, yazıcı betiğe veya izlenen belgeye işlenmezse başka makinede kurulum aynı yapıyı üretmez; "bende çalışıyor" kurulum sözleşmesini bozar ve açık borç bırakır.
- *Nasıl:* her yerel yapılandırma/araç değişikliği aynı yayında kurulum protokolüne (`KURULUM.md`), yazıcı betiğe/teste veya belgeye işlenir; mevcut kurulumlar için güncelleme adımı yazılır; doğrulayıcı ve testler yeni durumu denetler; yalnız bu makinede kalan çözüm kapanmış sayılmaz. Repoyu kuran bütün ajanlar farklı bilgisayarlarda aynı sonucu almalıdır; bu kural KALICI öğrenmede ve README/KURULUM'da da yazılıdır.
- *Bugünkü örnek:* Serena bellek araçlarının `excluded_tools` ile kapatılması ve `.serena/memories/` kaldırılması KURULUM'a ve `serenaProjeDurumu` beklentisine işlendi (2026-12-26); platform/ajan dosya yedekleri ve opsiyonel cli-alt-ajan `.eski-*` atıkları kaldırıldı; hiçbir araç kalıcı yedek/atık bırakmaz, eski kalıntılar sync/temizle ile temizlenir (2027-01-01).

**İ-14 — Karmaşa arttıkça hata artar; gereksiz mühendislik ve yapılar tespit edilip daha sade, daha kararlı çözümlere geçilir.** (A15; hedef: H-01, H-10, H-11)
- *Neden:* gereksiz yapı, ikinci yol ve karmaşa hata yüzeyini büyütür; sade çözüm daha kolay doğrulanır ve daha kararlı kalır.
- *Nasıl:* her yeni yapı/yol "gerçekten gerekli mi, mevcut yapı yetiyor mu?" sorusuyla denetlenir; gereksiz katman, ikinci yüzey ve çözüm yolu kaldırılır; bir hata yalnız o noktada değil, kaynağındaki karmaşayı azaltacak biçimde çözülür; sadeleştirmenin kanıtı (test, ölçüm) aynı yayında gösterilir.
- *Bugünkü örnek:* `kalite_kapi` tek refi olduğu gibi ripwire'a iletiyordu (tek ref yalnız o commit'i ölçer); taban `ref..` aralığına çevrildi. Hazırlık denetimi `language_servers` dolu mu diye bakıyor, proje dosyalarının dilini saymıyordu; `serenaProjeDurumu` ile `serenaProjeUygula` aynı sınırlı `projeDilSunuculari` algılamasını kullanır (2026-12-26).

**İ-15 — Her görevde en üst düzey kalite ve kusursuz sonuç hedeflenir; ürün gereksiz karmaşadan arındırılmış, yalın ama eksiksizdir; her projede alanının zirvesinde, hatasız ve en iyi ürün ortaya konur.** (A16; hedef: H-01, H-10, H-13)
- *Neden:* sadelik hata payını sıfıra indirir; gereksiz karmaşa hata yüzeyini büyütür; zaman en iyi sonucu verecek biçimde kullanılır.
- *Nasıl:* anayasa 1.9'da ajan kuralı olarak bağlanır ve H-13 hedefiyle izlenir; her değişiklik "en iyi sonuca yaklaştırıyor mu, gereksiz karmaşa ekliyor mu?" süzgecinden geçirilir; gereksiz katman, ikinci yol ve süs eklenmez, eksik parça bırakılmaz.

**İ-16 — Kullanıcının her kalıcı tercihi ve düzeltmesi aynı işte kurala dönüşür: Trail'de `standing`/`KALICI:` öğrenmesine yazılır, repo davranışını değiştiriyorsa repo belgesine işlenir ve sonraki oturumlarda uygulanır.** (A17; hedef: H-01, H-07, H-10)
- *Neden:* konuşmada kalan ya da özetten düşen tercih her oturumda yeniden hatırlatılır; kendini besleyen yapı, tercihin kalıcı kayda ve davranışa dönüşmesiyle çalışır.
- *Nasıl:* kalıcı tercih/düzeltme anında `trail not` `alwaysFollow: true` (`--always-follow`; yerel `standing`/`kind: guardrail`) ve `KALICI:` başlığıyla öğrenme yazılır, eski kayıt `replaces` ile devralınır; repo davranışını değiştiren tercih aynı yayında repo kuralına/belgesine işlenir; kancalı platformlarda (ZCode/Antigravity) oturum açılışı standing/KALICI öğrenmeleri önce gösterir, her platformda `trail oku` çok kelimeli AND araması yapar ve `tam: true` tüm listeyi verir; yayın sonrası `agents-tr sync` her zaman çalıştırılır.

## 3. Hedef başına dikkat noktası ve ders

Hedef numaraları [hedef belgesinin](repo-hedefi-ve-ajan-davranisi.md) Bölüm 3'ündendir; H numarası hedef kimliğidir, çağrı sırası değildir (çağrı sırası `01-yuklenecekler/arac-talimati.md`'dedir). Kanıtlar 2026-12-19 ve 2026-12-20 çalışmalarında ölçüldü; tarih ilgili hücrede yazılıdır.

| Hedef | Dikkat noktası | Çıkarılan ders (kanıt) |
| --- | --- | --- |
| H-01, H-02 — doğruluk, uydurma yok | Sürümle ölç, sonra yaz; öğrenmeyi sınırla ve kaydet | "ZCode şemaları erteler" iddiası 2026-12-19'da ölçümle çelişip `doğrulanmalı`'ya indirildi; 2026-12-20 canlı oturumda MCP araç şemaları ertelenmiş listelendi ve araç aramasıyla yüklendi → erteleme notu talimata geri eklendi. context7 yalnız gerekli bölümü kullanılan sürümle okur; özetlenir, kaydedilir, aynı konu yeniden sorgulanmaz. |
| H-03, H-04, H-05 — kod araçları | Aynı soruya ikinci yüzey açılmaz; resmî araç esas, köprü yalnız eksik parçayı taşır | Köprü harita ve çağrı zinciri taşıyordu (aynı soru iki yüzeyden) → köprüdeki `trail` yalnız öğrenme (`not`, `kontrol`). Trail araçları yalnız Trail indeksli repoda ve çalışma dizini repo köküyken görünür; harita `trail build` ile kurulur (init gerekmez); 2026-12-25'te bu repoda kuruldu, 6 araç / indeksli. `.mjs` içeren repoda Serena `language_servers` boş kalır → `.serena/project.yml`'a `language_servers: [typescript]` ve `excluded_tools: [onboarding, search_for_pattern, read_memory, write_memory, edit_memory, delete_memory, rename_memory, list_memories]` yazılır (bellek araçları kapatılır, `.serena/memories/` kaldırılır), yeni oturum gerekir; taze süreçte `serena project health-check` geçti (2026-12-19). İkinci doğrulama (2026-12-20): köprü 8 ripwire eylemi, Trail `find_all`/`file_api` ve context-mode `ctx_resume`/`ctx_index`/`ctx_batch` talimatta; `--doc-drift` harici API adları nedeniyle kapı değil teşhis. `--duzen-kapisi` mevcut kod dosyasında Serena incelemesi, tüm kod yazmalarında ripwire hazırlık eylemi (`kod_ara`/`etki`/`test_sec`) ister; eksikse her denemeyi reddeder; yeni dosya ve `run_batch cmds/jobs` kapsanır (2026-12-26). |
| H-06 — komut (Windows) ve büyük çıktı | Kanca yalnız oturum açılışında yüklenir; context-mode ZCode'da resmî kancalarla çalışır; ZCode dışındaki kancasız platformlarda MCP araçları elle çağrılır (otomatik yönlendirme/oturum durumu yok), kanca kurulmaz, yalnız `server.mjs --agent` çalışır; sayı/hash komutla teyit edilir | fastsh yalnız Windows 10/11'de; PreToolUse zorlayıcı kancası `install --with-rules` ile kurulur. context-mode ZCode'da resmî kancalarla (SessionStart/UserPromptSubmit/PreToolUse/PostToolUse) kurulur; ZCode dışındaki kancasız platformlarda otomatik yönlendirme yoktur (yalnız `server.mjs --agent`). Büyük çıktı fastsh kanalından gelse de fastsh `max_output_bytes` + taşma dosyasıyla sınırlanır; ZCode'da context-mode PostToolUse araç çıktısını değiştirmez/indekslemez (context-mode `ke()` kümesi `zcode`'u içermez, ZCode sözleşmesi PostToolUse araç çıktısını değiştirmez — 2026-12-23 ölçümü: >8 KB çıktı indekslenmedi); Code Mode çıktısı özet olabilir, sayı/hash/tam liste komutla doğrulanır. Ters tırnaklı komut çift tırnak içinde kabukta çalıştı; `for` döngüsü kabuk ayrıştırma hatası verdi → betik dosyaya yazılıp dosyadan koşturulur. |
| H-07 — kayıt | Başarısız deneme komutu ve hata bölümüyle kayda geçer; kapsam varsayılanı `--team` | `--team` (repo `.trail/learnings/`) ve `--just-me` (`~/.trail`) yalnız `trail init` kapsam bayraklarıdır; `trail note --personal` kişisel öğrenmeyi `~/.trail` içinde tutar; `trail check` yalnız `--base`/`--json` alır. Windows'ta `GIT_CONFIG_GLOBAL` boş aygıt yolu git'i `\\.\nul` hatasıyla düşürdü → var olmayan dosya yolu kullanılır. |
| H-08, H-09 — sessiz düşüş yok, araçlar birlikte | Kancalar olay + koşul matrisiyle kurulur; uyum yeni oturumda ölçülür; açılış eşleyicisi tüm `SessionStart` kaynaklarını kapsar | Kancalar oturum açılışında okunur; oturum başladıktan sonra eklenen kanca koşmadı (2026-12-19). `TALIMAT_ESLESME` `startup`'ı dışarıda bırakınca `session.resumed` ile açılan oturumda köprü talimatı hiç gelmedi → beş değerli eşleşme (`startup/resume/fork/clear/compact`). `yerel_durum` `trail: var` yanlış pozitifi verdi (`.trail` dizini ≠ `graft` indeksi) → indeks ayrımı ve hazırlık kanıtı. fastsh üzerinden yapılan `rg`/`cat` Serena `remind`'ine görünmez (yalnız `Read|Bash` sayar) — kabul edilmiş sürtünme. |
| H-10 — aynı kurulum ve "kuruldu" kanıtı | Tek gerçek tek yer; sabit yol araç; yazıcılar idempotent; kanıt etiketli klonda | Zaman aşımı değerleri altı belgede elle yazılıydı, ikisi farklıydı → `araclar/mcp-tarifleri.mjs` `ZAMAN_ASIMI_SN` tek kaynak oldu (E-06). "16/16 satır kuruldu" doğruydu ama araç çalışmıyordu; liste komutuna güvenilmez, işlev araç çağrısı/günlük ile doğrulanır. CI iş akışı yalnız `main`'de koştuğu için dalda kalan 42 (ubuntu) / 45 (macos) makineye bağımlı test ancak merge'de göründü: sahte ortam `NPM_PREFIX` vermiyordu (`npmKoku` POSIX'te `/usr/local`), sahte ikililerde çalıştırma biti yoktu, `agy` gerçekten kurulu varsayılıyordu, kısayol testleri Windows'a özgüydü. Ders: testler makine bağımsız yazılır ya da dalda CI (`workflow_dispatch`) koşulur. |
| H-11, H-12 — isteğe bağlı katman | Yalnız kullanıcı isterse; mekanizma hazır | `04-cli-alt-ajanlar/` opsiyonel paketi uygulandı: yalnız kurulu ve seçilen CLI için ikinci görüş becerisi (`~/.agents/skills/<ad>/SKILL.md`) yazılır; host alt ajanı açılmaz (host model kotasına bağlıdır; `agy` CLI kendi kotasıyla koşar); bu makinede `agy-ikinci-gorus` ve `opencode-ikinci-gorus` kurulu, `qodercli` kurulu/seçilmedi, `cline` yok; `sor agy` 2026-12-20'de ve `sor opencode` 2027-01-01'de çıkış 0 ve ağaç değişmedi (agy: 106,8 sn özet; 19,7 sn dosya okuma). Başsız `agy` çalışma dizini dışı okumayı otomatik reddeder (`denied_actions: read_file`, `SUCCESS` ve boş yanıt); geçerli yanıt varsa stderr `auto-denied` notu başarıyı düşürmez; `sor` izin reddini Türkçe hata ve çıkış 4 ile raporlar. 2027-01-01 kök neden düzeltmesi: `agy-alt-ajan` host alt ajanı ZCode `account:zai-start-plan`/`GLM-5.4` hesabında koşup `Insufficient Start Plan balance` ile düştü, `agy` CLI hiç çağrılmadı; host alt ajan tanımları kaldırıldı, beceri kurulumuna geçildi. Proje katalogları (`03`, `05`–`12`) global kurulmaz; yalnız bölüm linki + açık istek ile `proje-kur`/`skills-yukle` çalışır. |
| H-13 — kalite ve yalınlık | Her görevde en üst düzey kalite ve kusursuz sonuç hedeflenir; ürün gereksiz karmaşadan arındırılmış, yalın ama eksiksizdir | İ-15 ile anayasa 1.9'a bağlandı; yeni kural eklenirken eşdeğer sıkıştırma yapılır ve 24.000 sınırı `dogrula` ile her yayında ölçülür (2026-12-31). |
| Hepsi — karmaşa olmasın | Yeni karar eski yapıyı kaldırır; durum yazısı kanıtla güncellenir; numara yerine anlamlı ad | 2026-12-20 bağımsız denetimi (3 alt ajan) `docs/` ve ürün belgelerinde bayat durum, çoğaltılmış bağlantı ve çelişkileri çıkardı; bulgular `md/denetim-2026-12-20.md` (yerel) ve bu belgelerdeki düzeltmelerle kapatıldı. Ders: "taslak/onay bekliyor" gibi durum cümlesi kanıtla güncellenmeden bırakılmaz. |
| Hepsi — güvenlik ve gizlilik | Sır ve kişisel veri yazılmaz (yollar `%USERPROFILE%`, `%LOCALAPPDATA%`, `%APPDATA%` biçiminde); klonun `.git/config`'i açılmaz; `serena_config.yml` yalnız upstream `serena init` ile şablondan oluşur, araçlarımızca okunmaz/yazılmaz/yedeklenmez; kişisel tarayıcıya dokunulmaz; telemetri kapalı | — |

### Doğrulanmış tespitler — yeniden araştırma yapma (2026-12-20)

Bu satırlar canlı MCP el sıkışması, CLI yardımı ya da kaynak koduyla doğrulandı; aynı soruyu yeniden açmak yerine buradaki sonucu kullan. Yeni kanıt sonucu değiştirirse satır güncellenir; kanıtsız varsayım eklenmez.

| Tespit | Kanıt | Sonuç / ders |
| --- | --- | --- |
| Serena proje araç dışlaması | `.serena/project.yml` `excluded_tools: [onboarding, search_for_pattern, read_memory, write_memory, edit_memory, delete_memory, rename_memory, list_memories]`; canlı MCP `tools/list` (2026-12-26): proje içi ZCode 14, Antigravity/OpenCode 14; proje dışı 23/24 | Sekiz araç dışlanır (onboarding, search_for_pattern, altı bellek aracı); `.serena/memories/` kaldırılmıştır; karar kanıtı Trail learnings'tedir. Yazıcı `araclar/serena-proje.mjs`; araç sayısını varsayma, el sıkışmayla doğrula. |
| Trail MCP tazeliği | `dist/graph/refresh.js` `ensureFreshGraph` ve `dist/mcp/tools.js`: her sorgudan önce grafik otomatik tazelenir; `trail_check_freshness` `NO_REFRESH_TOOLS` içindedir | `trail_check_freshness` rutin zorunlu adım değil, yalnız sapma/CI teşhisidir; her oturumda çağırmak gereksiz maliyettir. |
| Trail arama araçları | MCP şeması (2026-12-20): `trail_find_all` indeksli dosyalarda regex aramasıdır (tüm eşleşmeler; çoklu sorgu değil); `trail_file_api` dosya imza/aralık görünümüdür | `trail_find_code` top-N kaçırabilir → tüm eşleşmede `trail_find_all`; tam dosya okumadan önce `trail_file_api`; `trail_find_all` "çoklu sorgu" sanılmaz. |
| ripwire köprü kapıları | `ripwire --help` 0.7.2: `--edit-check`, `--quality-delta`, `--safe-delete`; köprü eylemleri `duzen_kontrol`, `kalite_kapi`, `silme_kontrol`; `--quality-delta` çıkış 2 | Çıkış 2 engelleyen kalite bulgusudur, hata değil; bayrak desteği `--help` ile önbellekli denetlenir, eski sürümde net hata verilir. `ripwire --doctor` kurulum kanıtı; `--scan-skills` beceri kopya öncesi taramasıdır. |
| ripwire kalite ölçümü | `ripwire . --quality-delta` (2026-12-20): refactor sonrası `yerelAraclar` karmaşıklık 67→5, `ripwire` 18→0; iki kısa dönem churn (preexisting-worse) gitignored `.ripwire_quality_acks` ile gerekçeli kabul edildi (gating=0, verdict=warn); ayrıca yeni `ripwireArgumanlari` complexity 16>15 (non-gating), 3 minor churn ve 15 kapsanmamış etki raporlandı. `--doc-drift` bu repoda KURULUM/platformlar için 10 drift verdi (harici API adları) | Kalite kapısı gerçektir; `--quality-delta` çıktısını kendi değişikliğinde koş. `--doc-drift` bu tür belgelerde yanlış pozitif üretir; kapı değil teşhistir. |
| context-mode araçları | MCP şemaları (2026-12-20): `ctx_resume` sıkıştırma/oturum devamı özeti; `ctx_index` + `ctx_search` büyük dosya/URL; `ctx_batch` çok komut + sorgu | Kancasız platformlarda elle çağrılır; `ctx_batch` Windows'ta ikinci yüzey değildir (fastsh `run_batch`), Windows dışında (fastsh yok) çoklu komut yüzeyidir. |
| context7 deneysel kod araçları | Upstream `diff-code`/`code-tools`/`get-upgrade-guide`: harici kütüphane kaynak kodu ve sürüm farkı; deneysel, `--experimental`/`CONTEXT7_EXPERIMENTAL=1` ya da dashboard/hesap ile açılır | Yerel repo araması Trail/ripwire/Serena/Read'dedir; `diff-code`/`code-tools` bu soruyla aynı değildir, kapalı kalır; kararlı sürümde yalnız izole sürüm yükseltme profilinde ölçülür. `get-upgrade-guide` ikinci doküman yüzeyi açmadığı için kapalı kalır (Tablo 1 kararı). |
| Beceri ve köprü yüzeyi | Kurulu 16 `ripwire-*` becerisi CLI örneği içerir; köprü `ripwire` tek ajan yüzeyidir (8 eylem; şema ≈3,6 KB) | Beceriler iş akışı referansıdır; komut örnekleri doğrudan çalıştırılmaz, köprü eylemine eşlenir; karşılığı olmayan bayrak kullanılmaz. |
| 03-obsidian kancası | `araclar/proje-kur/sablonlar/obsidian-kanca.mjs` (2026-12-20): sembolik bağlantı reddi `realpath` eşitliğiyle zaten vardı; kırpma KONU'da başı, PROFIL/INDEKS/BECERI'de sonu kesiyordu; ayar tek dosyada makine yolu taşıyordu; yazma aracı yoktu | Baş+son dengeli kırpma (frontmatter/başlık korumalı), `--kaydet` (160 karakter, tarih, tekrar, sahiplik kontrollü `O_EXCL` kilit), `--baslat`, sınırlı `--ara`, `--istem-stdin`, katmanlı ayar + `.gitignore`, istek/oturum bayat uyarısı, veri sınırı ve `--durum` doluluk paneli eklendi; bağımsız denetimde bulunan istek bayatlığı, kilit yarışı, bozuk ayar düşüşü ve etiket bölme kapatıldı. Şişirme yapılmadı: değişmeyen `linkler.md` damgası korunur; `kayitlar/` ayrımı kasa tarafındadır; `kasa-push.ps1` repo dışıdır; `görsel`/`fiyat` kod bağlamında daraltıldı (testli). |
| fastsh yüzeyi | `fastsh --version` 1.6.0; `fastsh --help` alt komutları; `fastsh run "fetch --help"` (2026-12-20) | MCP yüzeyi 3 araçtır (`run`, `run_batch`, `session`); `fetch` ayrı MCP aracı değil `run` içinde yerleşik komuttur (1 saat önbellek, `--raw/--fresh/--query/--section`). `arac-rolleri.md` ve `envanter.md` bu ayrımı yazar; WebFetch yönlendirmesi context-mode'da, resmî doküman gerçeği context7'dedir. |
| ZCode kancaları ve düzen kapısı | ZCode 4.2.1 `zcode.cjs` kanca şeması (2026-12-20): Stop girdisi `hook_event_name`, `last_assistant_message`, `tool_call_count` (`toolCallCount`), `stop_hook_active` taşır; Stop çıktısı `{decision:"block", reason}` veya `{continue:true, additionalContext}` ile devam ister; `hooks.events` yedi olay, process alanları `type/command/args/timeoutMs/statusMessage`, command alanları `shell/timeout/async` ile sınırlıdır | `kapanis-denetle.mjs` ZCode Stop girdisini (eşik `toolCallCount` ≥ 10, `block` çıktısı) ve Antigravity biçimini birlikte destekler; `zcodeKancalari` Stop grubunu ekler; `ajan-yaz` `kapanis-denetle.mjs` kopyasını ZCode için de ister. `--duzen-kapisi` Serena sembolik düzenleme araçlarını ve fastsh yazma komutlarını da denetler; context-mode kancasının ZCode eşleşmesi kanonik biçimde context-mode'a bırakılır (fastsh genişletmesi yok); `--duzen-kapisi` eylem bazlı işaret ister ve tek-seferlik bypass yoktur. `dogrula --cevre` kanca alan/olay/matcher şemasını doğrular. |
| Repo kalite ve damga denetimi | `ripwire . --quality-delta --json` (2026-12-20, 66df77a): `gating=0`, `regressions=0`, `minor=0`, `value-ref-excluded=15`; `.github/workflows/dogrula.yml` `pull_request` ve `workflow_dispatch` taşır; `dogrula.mjs` `docs/` dizinini damga denetiminden atlıyordu | Önceki 15 kapsanmamış etki ve karmaşıklık bulgusu mevcut HEAD'de kapanmıştır; `.ripwire_quality_acks` gerekçeli istisna kaydı belgelenir. `docs/` sürümlü üç belge artık damga/katalog/tag denetimine dahildir. CI `pull_request` zaten vardır; yalnız doğrudan dal `push`'u tetiklenmez (gerekirse `workflow_dispatch`). |

| Tarayıcı geçişi (2026-12-25) | `chrome-devtools-mcp` 1.17.0 canlı `tools/list`: **38** araç; `--memoryDebugging` ile **51**; CLI 69 komut; `chrome-devtools start --performanceCrux=false --usageStatistics=false` daemon args'ında `--no-performance-crux --no-usage-statistics`; fastsh `run` başlattığı detached Chrome/daemon çocuklarını kapatır, WMI (`Invoke-CimMethod Win32_Process Create`) ile başlatılan Chrome/daemon sonraki çağrılarda yaşar; `agent-browser --cdp` daemon `tab` ile uyandırıldığında `console` geçmişi korunur | `tarayici.mjs ab/cd` sarmalayıcıları aynı ayrılmış Chrome'a CDP ile bağlanır; başlatma Windows'ta WMI, POSIX'te detached; telemetri bayrakları zorunlu; `chrome-devtools` MCP girdisi yoktur. |

## 4. Bilinen tuzaklar

Yalnız Bölüm 3'te ders olarak yer almayan tuzaklar; oradaki dersler burada yinelenmez.

| Tuzak | Ne oldu | Yerine ne |
| --- | --- | --- |
| Kancada şemada olmayan alan | Olay kaydı yok; şemada olmayan alan taşıyan kanca sessizce düşebiliyordu (2026-12-20'ye kadar `dogrula` yalnız `onError` örneğini yakalıyordu) | `dogrula --cevre` hooks üst alanlarını, olay adlarını, matcher regex'ini ve process/command kanca alanlarını denetler (KURULUM §6) |
| Kurucular artık bırakıyor | Önbellek, kısayol, kurulumcu `*.bak` atıkları | Atık temizliği aşaması ve `temizle.mjs` |
| Türkçe dosya adı elle yazıldı | Kısayol adında karakter bozuldu | Kısayol araçla üretilir |
| Kanca oturumdan sonra eklendi | Yeni kanca oturumda koşmadı; oturum içi "kuruldu" sanıldı (2026-12-19) | Kanca değişikliğinden sonra yeni oturum/reload; doğrulama yeni oturumda |
| `node --test --test-name-pattern` eşleşmeyen desen | Test sessizce atlanır, dosya düzeyi "ok" görünür (kanıt: yanlış yazılan desen yalnız dosya satırı verdi) | Deseni test başlığından kopyala, eşleştiğini alt test satırından doğrula ya da dosyanın tamamını koş |
| Serena `replace_content` bu repoda CRLF yazar | Çalışma ağacına CRLF yazdı (`text=auto eol=lf` uyarısı) | Düzenlemeden sonra LF'e çevir; `git ls-files --eol` ile doğrula; `arac-talimati.md` sembolik araçları ve LF denetimini yazar |
| Kaynak belge değişince `llms-full.txt` bayatlar | `dogrula` ve `llms-uret --denetle` "güncel değil" ile kırmızı | `node araclar/llms-uret.mjs` çalıştır, sonra `--denetle` |
| Sürümlü `docs/` belgesi denetim dışı sanılır | Eski kuralda `docs/` damga/katalog/tag denetiminden atlanıyordu | `docs/repo-*.md` ve `docs/arac-yapilari-kullanim-tablosu.md` bugün `dogrula` kapsamındadır; `docs/README.md` sürümsüz olduğu için kapsam dışıdır |
| CI'nin yalnız `main`'de koştuğu sanılır | Eski notta `pull_request` gözden kaçmıştı; iş akışı `pull_request` ve `workflow_dispatch` taşır | PR'lar ve elle tetikleme koşar; yalnız doğrudan dal `push`'u tetiklemez, gerekirse `workflow_dispatch` kullanılır |

## 5. Süreç malzemesi — yerel kalır

| Yol | İçerik | Git durumu |
| --- | --- | --- |
| `md/superpowers/` | bir çalışmanın tasarım belgesi ve uygulama planları | yok sayılır (`.gitignore`: `/md/`) |
| `md/global-kurulum-bulgulari-*.md`, `md/denetim-*.md` | kurulum bulgu envanteri ve denetim raporları (kimlikli, kanıtlı) | yok sayılır |
| `.superpowers/` | görev defterleri, brifler, inceleme raporları, duraklatma kaydı | yok sayılır |
| `.serena/` | Serena proje yapılandırması (bellek araçları kapalı; `.serena/memories/` kaldırıldı) | yok sayılır |
| `.ripwire_quality_acks` | ripwire kalite kapısı kısa dönem churn istisna kayıtları (gerekçeli) | yok sayılır |
| `.trail/` | Trail öğrenme kayıtları (bu repoda yerel; harita `.trail/cache` altında `trail build` ile) | yok sayılır (`/.trail/`) |
| `graft/` | Trail kod haritası (üretilirse) | yok sayılır (`/graft/`) |

Sahip kararı (2026-12-19): "bunların takip edilmesine gerek yok". Kalıcı değer taşıyan her şey (karar, ölçülen değer, gerekçe) izlenen belgelere işlenir; işlenmeyen bulgu kaybedilmiş sayılır.

## 6. Açık borçlar ve kararlar

İ-12 uyarınca açık borç kalıcı değildir: her madde ya kapatılır ya gerekçeli karar kaydına bağlanır; yeni borç yalnız bu listede izlenir.

1. **CI — platform matrisi (kapandı):** Kök neden test altyapısının makineye bağımlı varsayımlarıydı (sahte ortamda `NPM_PREFIX` yokluğu, POSIX sahte ikililerde çalıştırma biti/`node` mutlak yolu, gerçek `agy` varsayımı, Windows-only kısayol testleri, `duzenekKur` symlink yolu); 2026-12-20'de düzeltildi. 2026-12-26: macOS arm64 kuyruğunun kök nedeni `macos-latest` kapasite kısıtıydı; iş 15 dakikada runner alamayınca (`The job was not acquired by Runner of type hosted`) düşüyordu. `.github/workflows/dogrula.yml` standart `macos-26-intel` runner'ına ve aynı dalda yeni push'un eski koşuyu iptal ettiği `concurrency` grubuna alındı; Ubuntu/Windows/macOS Intel × Node 24/26 matrisi 6/6 yeşil (koşu `51925378214`, 2026-12-26).
2. **Anayasa boyutu:** `AGENTS-tr.md` 23.987/24.000 kod noktası (13 boşluk); yeni kural tercihen bu boşluktan ya da eşdeğer sıkıştırmayla eklenir. Kural yerine araç veya Hafif kural metni tercih edilir.
3. **Alt ajan kayıt gizliliği:** Koşu kaydına giren istek/yanıt ve ham çıktı `[MASKELI]` sır kalıpları (GitHub/API belirteçleri, `Authorization`, token/parola/api-key değerleri, URL kimlik bilgileri) ve `%USERPROFILE%`/`%LOCALAPPDATA%`/`%APPDATA%` ev yolu maskesiyle yazılır; ham çıktı kuyruğu 4000 karakterle sınırlıdır; sır/kişisel veri içeren istemler `sor` ile sürülmez (README).
4. **Platform kapsamı:** `platformlar.md` 10 platformu belgeler; otomatik yazıcılar (`ajan-yaz.mjs`/`mcp-tarifleri.mjs`) ZCode, Antigravity ve OpenCode'u, `proje-kur` proje katalogları bağlamında DSH'yi kapsar (DSH global MCP elle yazılır); diğer satırlar doğrulanmalı/elle kurulum referansıdır. Kapsamı genişletme/daraltma kararı sahip isteğine bağlıdır.
5. **Antigravity ölçümü:** Konuşma DB'leri protobuf adım/payload taşır; `olcum.mjs` metadata `call` alanından araç adlarını sayar, token ve durum ayrıştırma `doğrulanmalı`dır. ZCode/OpenCode ve köprü JSONL kayıtları tam ölçülür; Antigravity için token/durum okuması şema doğrulanınca ayrı iş olarak açılır.
6. **Canlı doğrulama:** `context7` canlı kullanımı (H-02) 2026-12-26'da `resolve-library-id` + `query-docs` (`/nodejs/node`, sürüm `24.22.3`) yanıtıyla doğrulandı; yeni oturumda kanca uyumu/`--duzen-kapisi` davranışı (H-09) yeni oturumda kapatılacak; `ctx_purge` yalnız kullanıcı onaylı hassas veri temizliğinde elle çağrılır (günlük akışta kapalı).

## Ek A — Sahibin özgün anlatımı (2026-12-19; 2026-12-20, 2026-12-25, 2026-12-26 ve 2026-12-31 özetleri)

Sahibin kendi sözleriyle. Yalnız yazım ve noktalama düzeltildi; sözceler korundu; anlaşılmayan ya da bozuk taşınmış yerler köşeli ayraç içindeki `?` ile işaretli. Her paragraf ilgili ilkeyi gösterir. 2026-12-20 ekleri (A11, A12), 2026-12-25 eki (A13), 2026-12-26 ekleri (A14, A15) ve 2026-12-31 eki (A16) sahibin o günkü anlatımının özetidir.

- **A1** (İ-01) Her repoyu kendi önerilen kurulum türüne göre en doğru şekilde kuralım; "yalnızca MCP" gibi yaklaşımlarımız eskide kalmış ve hatalı olduğu durumlar var ve kurduğumuz reponun en güncel halinden faydalanalım.
- **A2** (İ-02) Her ajana tek tek kurulum yapmak yerine desteklenen ortak noktaları (örneğin skill dizini) seçelim.
- **A3** (İ-03) Ana kod aracı (Trail) ile destekleyici yapıları (Ripwire, Serena, Context Mode) en yüksek verimi alacak kombinasyonlarda, birbirine engel olmayacak şekilde birlikte çalıştıralım.
- **A4** (İ-04) Ajan, görevin gerektirdiği araçların yalnızca alışılmış birkaç çağrısıyla yetinmeyip tüm işlevsel olanaklarını görev boyunca en mantıklı birleşimlerle kullanarak kendini üst seviyeye taşısın; bu ilke, araçlar güncellenince metnin eskimesi için araç adı taşımasın.
- **A5** (İ-03) Odak kaybına yol açacak fazlalıkları ve bağlamı gereksiz şişirecek durumları önceden fark edip bunlardan kaçınalım, önleyelim; doğru kombinasyon kurulumu yapalım.
- **A6** (İ-05) Yani buradaki sınırımız da şu: bir yapıyı kullanırken Context 7 ile o yapının dokümanında bilgiyi öğrendik; bu, doğru varsayım yapmayalım, öğrenelim; ama her adımda öğrenmek bağlamı gereksiz şişirir, odak kaybı yapar, yapacağımız işin kalitesini düşürür; o yüzden burada öğrendiğimiz bilgiyi özetleyelim; kendimizi buna göre bir yapıda tutmalıyız. Yani ajan bunu düşünmeli, bu kafada olmalı: ben yaptığım işi gerçekten dokümanına göre doğru yaparım ama her adımımda da işi uzatacak şeylerden kaçınırım.
- **A7** (İ-06, İ-05) Hedefimiz her zaman en yüksek kararlılık olsun; her yapının en kararlı halini kullanalım. Doğrusu için dokümana bakalım ama her seferinde anbean her şeye bakmayalım; nereye kadar bakılacağını sınırlandırıp her adımda tek tek dokümana dönerek işi uzatmayalım.
- **A8** (İ-07) Yani tekrar tekrarlıyorum: biz bunu belirli kodlama sınırlarıyla verirsek bağlama kaliteyi gereksiz çoğaltmış olacağız; bunu o kadar hafif bir yapıyla eklemeliyiz ki [repo omuza `?`] ajan bunu kendi düşünmeli ve ona göre hareket etmeli. Ama şunu yapabiliriz: o hareketin de her zaman geçtiği aynı yollar var; yani o yolun başka bir çözümü yoksa bunu daha önceden kodlayıp onun eline hazır verebiliriz — işte bu doğru bir yaklaşımdır. Sen bunu yaparken her zaman %100 buradan gideceksin; bu yola düştüğün zaman geçiş köprüsü bu; o zaman bu senin için hazır kodlandı; sen bunu her zaman kodlama [`?`]. Bizim doğru yaklaşımlarımız.
- **A9** (İ-08) Trail'de hataları zaman etiketli bir yapıda kayıt altında tutalım — bizim eklediğimiz bir çözüm, mesela.
- **A10** (İ-07; yeniden yazım — sahibin onayladığı kısa ifade, özgün sözcele değil) Her zaman aynı geçen ve alternatifsiz yol araç olarak tek kez kodlanır ve ajana hazır verilir; sabit işlem kural metnine yazılmaz.
- **A11** (İ-10; 2026-12-20 anlatımından özet) Ajanı adım adım yönetmeyiz; hedefi, kritik sınırları ve doğrulama ölçütünü veririz. Çok fazla yol gösterirsek ajanın performansı düşer, odak kaybı olur; ajan doğru kombinasyonlarla kendini en üst seviyeye taşımayı hedeflemelidir.
- **A12** (İ-11; 2026-12-20 anlatımından özet) Proje bazlı kurulan araçları biz kontrol edemeyiz; bizim kontrolümüz sürekli yüklenecek çekirdek araçlardır. Çakışan yapılar önceden çözülür; kurulumda bilgi yolu ajanın kendi güncel kurulum becerisi → resmî doküman (bağlantılar 15-dokumantasyon'dadır).
- **A13** (İ-12; 2026-12-25 anlatımından özet) Her zaman push edilecek en mükemmel sonu nasıl alırız? Daha iyi sonuç ne ise her zaman ona revize oluruz; bundan asla ödün vermeyiz, asla kaçmayız, borç bırakmayız.

- **A14** (İ-13; 2026-12-26 anlatımından özet) Bir yerde düzelttiğimiz şey repoya işlenmeli; repoyu kuran ya da önceden kurmuş ajan güncellerken aynı değişiklikleri yapmalı ki farklı PC'lerde aynı sonuç alınsın; hiçbir düzeltme yalnız makinede kalmamalı.

- **A15** (İ-14; 2026-12-26 anlatımından özet) Farklı oturumlarda bulunan sorunları en doğru ve mantıklı biçimde çözelim; gereksiz mühendislik yaptıysak, fazla yapılar kurduysak bunları tespit edip daha sade, daha kararlı çözümlere geçelim. Karmaşa arttıkça hata artıyor; bunu önleyelim ve bundan sonra dikkat edelim.

- **A16** (İ-15; 2026-12-31 anlatımından özet) Önceliğimiz her zaman en üst düzey kalite ve kusursuz sonuçtur; gereksiz karmaşadan arındırılmış, yalın ama eksiksiz ürünler geliştiririz, çünkü sadelik hata payını sıfıra indirir. Her projede alanının zirvesinde, hatasız ve en iyi ürünü ortaya koymak için çalışır, zamanı en iyi sonucu alacak şekilde kullanırız; bu vazgeçilmez değer ajanın zihninde, düşüncesinde ve yapısında olmalıdır.

- **A17** (İ-16; 2026-12-31 anlatımından özet) "agents-tr sync çalıştırayım mı?" diye her seferinde sorulmamalı; evet, bu her zaman çalıştırılsın ve sonraki oturumlarda da uygulansın. Ajan her böyle dediğim noktayı hatırlamalı; Trail ile doğru şekilde kaydedip tekrar kullanacak yapıda olmalı ve her yaptığı işte kendini bir üst seviyeye çıkartmalı; sürekli kendini besleyen, geliştiren bir repo yapısı kurduk, bu sonucu almak istiyoruz.
