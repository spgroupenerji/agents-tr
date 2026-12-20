---
description: "Bu repoyu şekillendirme ilkeleri: hangi belge neyi ifade eder; hedeflere giderken dikkat ettiğimiz noktalar ve çıkardığımız dersler; sahibin ilkeleri; bilinen tuzaklar; yerel kalan süreç malzemesi. Ajanların okuduğu bir kural dosyası değildir."
version: "v202612200845"
---

# Bu Repoyu Şekillendirme İlkeleri

> **Bu dosya neyi ifade eder:** ajanı hedefe ulaştırmaya çalışırken ([hedef belgesi](repo-hedefi-ve-ajan-davranisi.md), H-01…H-12) **dikkat ettiğimiz noktalar ve çıkardığımız dersler** — kısaca, ki repoyu geliştirirken aynı karmaşa bir daha olmasın.
> **Kim okur:** repoyu revize eden insan ve ajan. **Kim okumaz:** görev başındaki çalışan ajan ve kurulumu yapan ajan — bu dosya hiçbir kural dosyasına yazılmaz; içeriği `llms-full.txt`'ye birleştirilmez (yalnız README'deki katalog ve işaret satırlarıyla anılır).
> **Terim:** *repo* = Git reposu: projenin dosyaları ve değişiklik geçmişi; yerel kopya ve uzak kopya (sahip tanımı, 2026-12-19). "Repo" denir, "depo" denmez (sahip düzeltmesi, aynı gün).
> **Durum:** taslak — repo sahibinin yorumu bekleniyor (2026-12-19).

## 1. Önce katman — hangi belge neyi ifade eder

| Belge | Neyi ifade eder | Kim uyar |
| --- | --- | --- |
| Bu dosya | dikkat noktaları ve dersler; sahibin ilkeleri | repoyu revize eden |
| [Hedef belgesi](repo-hedefi-ve-ajan-davranisi.md) | ajan neye kavuşur; hedefler; her hedefe hangi araçla, neden o araçla — **açıklama, kaynak değil** | repoyu revize eden |
| Ana kural dosyası (`AGENTS-tr.md` → `AGENTS-en.md`) | çalışan ajan görev sırasında nasıl davranır — kuralın kendisi | çalışan ajan |
| Araç sırası ve roller (`arac-talimati.md`, `arac-rolleri.md`) | hangi soruda hangi araç, hangi sırada; hangi kanca neye karar verir | çalışan ajan |
| Kurulum protokolü (`KURULUM.md`, `platformlar.md`, envanter) | reponun bir makineye nasıl kurulduğu, doğrulandığı, kaldırıldığı | kurulumu yapan ajan |
| Araçlar (`araclar/`) | sabit yolların hazır kodlanmış hâli | ajanlar (çağırır) |

**Ayırt etme testi:** "Bu cümle ajanı doğrudan yönlendirir mi — görev sırasında uyulması istenen bir davranış söyler mi (yap, durur, sorar)?" — **Evet** → ajan kuralı, ürün tarafına yazılır. **Hayır** → burada kalır (sahip ilkesi, dikkat noktası ya da açıklama). Hedefi, gerekçeyi ve aracın kullanılış biçimini üçüncü ağızdan anlatan cümle ile öznesi "biz" olan cümle burada kalır; öznesinin "ajan" olması tek başına ürün sayılmaz.

**Ders (2026-12-19):** katman iki kez karıştı. (1) İ-07 anayasaya yazıldı — ajan için eylem içermeyen cümle her oturuma yüklendi; geri alındı. (2) Hedef belgesine "kurulum ajanının davranış sözleşmesi" tablosu kondu — o kurallar zaten `KURULUM.md`'de yaşar; açıklama belgesine ait değildi; kaldırıldı.

## 2. Sahibin ilkeleri

Kaynak: sahibin 2026-12-19 anlatımları; özgün metin bu dosyanın Ek A'sında durur (İ-09 hariç: kaynak paragrafı yok, Bölüm 6). Her ilke **ne**, **neden**, **nasıl** (bugünkü gerçekleşme; ilke değişmeden değişebilir) biçiminde durur; sahibin anlatımında neden geçmeyen ilkede *Neden* maddesi açılmaz (İ-06). Parantezdeki "hedef:" ilkenin hizmet ettiği hedefleri gösterir ([hedef belgesi](repo-hedefi-ve-ajan-davranisi.md), Bölüm 3).

**İ-01 — Her araç, upstream'inin önerdiği kurulumla ve en güncel kararlı sürümüyle entegre edilir.** (A1; hedef: H-02…H-09)
- *Neden:* "yalnız MCP" resmî parçaları (kural, beceri, kanca) söktü: fastsh kancasız iki oturumda hiç kullanılmadı, Serena'nın kancaları hiç kurulmadı, Trail'in ana sorgusu ajan yüzeyinde yoktu.
- *Nasıl:* bütünleşme matrisi ([platformlar.md](../platformlar.md), [envanter](../01-yuklenecekler/envanter.md)); kurulum upstream kurucularıyla ya da resmî tariflerle; sürüm ve yöntem raporlanır.

**İ-02 — Ajan başına tek tek kurulum yerine desteklenen ortak noktalar seçilir.** (A2; hedef: H-01, H-10)
- *Neden:* ajan başına elle kurulum N kat iş, N kat hata.
- *Nasıl:* ortak beceri kökü (`~/.agents/skills`); ortak kural dosyası sözleşmesi (aynı anayasa baytları, aynı yönetilen bloklar); tek tarife kaynağı (`araclar/mcp-tarifleri.mjs`).

**İ-03 — Ana kod aracı ve destekleyicileri en yüksek verimi veren, bağlamı şişirmeyen kombinasyonda, birbirini engellemeden çalışır.** (A3, A5; hedef: H-03, H-09)
- *Neden:* "engellemesin" eskiden "kanca kurma" diye uygulandı; engel kalkmadı, araçlar kalktı.
- *Nasıl:* kanca karar matrisi — aynı olayda birden çok kanca, her biri farklı koşula karar verir ([arac-rolleri.md](../01-yuklenecekler/arac-rolleri.md)); uyum yeni oturumda ölçülür; aynı soruyu yanıtlayan ikinci araç yüzeyi eklenmez.

**İ-04 — Ajan, araçların alışılmış birkaç çağrısıyla yetinmez; tüm işlevsel yeteneklerini en mantıklı birleşimlerle kullanır. İlke araç adı taşımaz.** (A4; kuralın kendisi ana kural dosyası 4.2'de; hedef: H-02…H-09)
- *Neden:* araç adı taşıyan metin araç güncellenince eskir.
- *Nasıl:* kuralın kendisi ana kural dosyasındadır (4.2); araç adı ve sıra yalnız tek kaynakta durur (`01-yuklenecekler/arac-talimati.md`), oradan kural blokuna ve köprü talimatına akar.

**İ-05 — Doğrusu dokümandan öğrenilir; öğrenme sınırlandırılır, özetlenir, kaydedilir; aynı konu her adımda yeniden sorgulanmaz.** (A6, A7; hedef: H-02)
- *Neden:* hiç bakmamak varsayım demektir; her adımda bakmak bağlamı şişirir, odağı kaybettirir, işin kalitesini düşürür.
- *Nasıl:* ajan tarafı bir **tutumdur**: "İşimi dokümanına göre doğru yaparım; işi uzatacak şeylerden kaçınırım" — kuralda hafif tutulur (2.4, 4.11, 5.2), kodlama sınırına çevrilmez. Bakım tarafında: sürüme duyarlı karar yazılmadan önce ölçülür; değer tarih ve kaynakla yazılır; kanıtsız iddia `doğrulanmalı`dır.

**İ-06 — Hedef her zaman en yüksek kararlılıktır; her yapının en kararlı hâli kullanılır.** (A7; hedef: H-01, H-10)
- *Nasıl:* "en yeni" değil "kararlı ve kanıtlı" (anayasa 1.1 sırası); her değişiklik geri alınabilir (`plan` modu, yedek, kaldırma listesi); yayınlar etiketlidir.

**İ-07 — Her zaman aynı geçen ve alternatifi olmayan yol tek kez araca kodlanır ve ajana hazır verilir; kural metnine yazılmaz. Karar gereken yer ise hafif kural metniyledir; ajan onu kendi düşünür.** (A8, A10; hedef: H-10, H-11)
- *Neden:* sabit adım metne yazılırsa ajan onu her seferinde yeniden uygular; kodlanırsa bir kez yapılır, test edilir, her kurulumda aynı çıkar. Tersinde tutumu kodlama sınırına çevirmek kuralı ve bağlamı gereksiz çoğaltır.
- *Ölçüt:* "Bu yolu her kurulumda, her görevde %100 aynı mı geçeceğiz?" — **Evet** → araç. **Hayır** → hafif kural metni.
- *Bugünkü örnekler:* yapılandırma yazıcıları (`araclar/ajan-yaz.mjs`), temizlik ve kaldırma (`araclar/temizle.mjs`), tarayıcı kısayolu, zaman aşımı tablosu, kurulu CLI'leri başsız sürme (`04-cli-alt-ajanlar/`, tasarımda).

**İ-08 — Hatalar zaman etiketli yapıda kaydedilir; kod aracının öğrenme kaydında, bizim eklediğimiz çözümler dâhil.** (A9; hedef: H-07)
- *Neden:* aynı hatayı ikinci kez araştırmak en pahalı tekrardır. *Nasıl:* [hafıza-politikası](../01-yuklenecekler/hafiza-politikasi.md); başarısız deneme komutu ve hata bölümüyle kayda geçer.

**İ-09 — Nihai yapı her kurulumda aynı kurulur.** (hedef: H-10; Ek A'da kaynak paragrafı yok)
- *Nasıl:* yazıcılar idempotent; değerler tek kaynaktan; kurulumdan sonra doğrulayıcı çıkış 0; kurulum manifesti (`kurulum.json`) neyin kurulduğunu yazar; kaldırma listesi manifestten türer.

## 3. Hedef başına dikkat noktası ve ders

Hedef numaraları [hedef belgesinin](repo-hedefi-ve-ajan-davranisi.md) Bölüm 3'ündendir. "Ders" sütunundaki her kanıt 2026-12-19 çalışmasında ölçüldü.

| Hedef | Dikkat noktası | Çıkarılan ders (kanıtı) |
| --- | --- | --- |
| H-01, H-02 — doğruluk, uydurma yok | Sürümle ölç, sonra yaz; öğrenmeyi sınırla ve kaydet | "ZCode şemaları erteler" iddiası ölçümle çelişiyordu → `doğrulanmalı`'ya indirildi, talimattaki erteleme satırı kaldırıldı (E-05) · **2026-12-20:** ZCode MCP araç şemalarını oturumda erteliyor (canlı oturum: şemalar ertelenmiş listelendi, çağrıdan önce araç aramasıyla yüklendi) → erteleme notu talimata geri eklendi, canlı açılış bloğuna ertelenmiş şema yükleme yönlendirmesi yazıldı |
| H-03, H-04, H-05 — kod araçları | Aynı soruya ikinci yüzey açılmaz; resmî araç esas, köprü yalnız eksik parçayı taşır | Köprü harita ve çağrı zinciri taşıyordu (aynı soru iki yüzeyden) → köprüdeki `trail` aracı yalnız öğrenme taşır · 2026-12-19 ana oturum: Trail MCP 0 çağrı, Serena 8/8 hata, başarılı yapısal çağrı 0 → düşüş ilkesi, yapısal erişim merdiveni, işlevsel hazırlık (`indeksli`, `yapilandirilmis`), canlı açılış bloğu |
| H-06 — komut ve büyük çıktı | Betik dosyaya yazılır, dosyadan koşturulur; komutun çift tırnağına gömülmez | Ters tırnak kabukta komut çalıştırdı; `for` döngüsü kabuk ayrıştırma hatası verdi |
| H-07 — kayıt | Başarısız deneme komutu ve hata bölümüyle kayda geçer | Windows'ta `GIT_CONFIG_GLOBAL` olarak boş aygıt yolu git'i `\\.\nul` hatasıyla düşürdü → var olmayan bir dosya yolu kullanılır |
| H-08, H-09 — sessiz düşüş yok, araçlar birlikte | Kancalar olay + koşul matrisiyle kurulur; uyum yeni oturumda ölçülür; açılış eşleyicisi tüm `SessionStart` kaynaklarını kapsar; kod düzenlemesi Serena'sız geçmez | Kancalar yalnız oturum açılışında yüklenir — oturum içinde "kuruldu" sanıldı; yazıcılar bitince tek yeniden başlatma, doğrulama yeni oturumda · 2026-12-19: zorlama kancaları oturum başladıktan sonra eklendi, hiç koşmadı; `yerel_durum` `trail: var` yanlış pozitifi verdi (`.trail` dizini ≠ `graft` indeksi) → indeks ayrımı + açılış dışı olaylarda yeniden başlatma uyarısı · **2026-12-20:** `TALIMAT_ESLESME` `startup`'ı dışarıda bıraktı, kurulu kanca `resume|fork`'u kapsamadı → `session.resumed` ile açılan oturumda köprü talimatı hiç gelmedi; ajan Serena etkinken `Edit` ile düzenledi → resmî beş eşleşme değeri (`zcode-guide` 0.3.0), doğrulayıcıda eşleyici kapsam denetimi, `--duzen-kapisi` (bir kez deny + yönlendirme), ertelenmiş şema uyarısı, alt repo ölçümü · **2026-12-20 (2):** Serena çözümünden sonra ripwire/Trail köprüsü/context-mode yine prose'a kalmıştı: bu MCP şemaları oturumda erteleniyor (önce araç araması gerek), ripwire için kapı yoktu, context-mode kancası `fastsh` kanalını görmüyor → `--duzen-kapisi` ripwire'ı da kapsar (`kod_ara` ile işaretler), canlı blok değişiklik kapılarını ve ertelenmiş şema yükleme notunu araç adlarıyla yazar |
| H-10 — aynı kurulum | Tek gerçek tek yer; sabit yol araç; yazıcılar idempotent; kanıt etiketli klonda | Zaman aşımı değerleri altı belgede elle yazılıydı, ikisi farklıydı → tek tabloya bağlandı (E-06); çapraz denetim 7 ayrılık buldu (değer, komut, sürüm iki belgede farklı) |
| H-10 — "kuruldu" = işlev | İşlev araç çağrısıyla, yapılandırma dökümü ve günlük kaydıyla doğrulanır; liste komutuna güvenilmez | "16/16 satır kuruldu" doğruydu ama araç çalışmıyordu; bir platformun liste komutu boş bastı |
| H-10 — doğrulama gücü düşmez | Test atlanmaz; doğrulayıcının sınırı sayıya gömülmez | Etiket yokken 19 test kırmızıydı → testler geçici etiketli klonda koşar. `linkler.md` denetimi yalnız 01–14 aralığına bakıyordu; 15. dizinde sessizce atlanacaktı → sayı sınırı yerine iki basamaklı dizin adı biçimi |
| H-11, H-12 — isteğe bağlı katman | Yalnız kullanıcı isterse; tasarım aşamasındaki mekanizma onay bekler | Ders henüz yok |
| Hepsi — karmaşa olmasın | Yeni karar eski yapıyı kaldırır; numara metne yazılmaz; katmanı belirsiz cümle sahip'e sorulur | Toplam 213 düzenleme (`doğrulanmalı`; bulgu dosyasında izi yok): protokol 84, platform matrisi 37, anayasa 28; dört tarih notu yan yana. İki kaydırmada 6 bölüm başlığı ve 4 satır geride kaldı → numarasız ad ("proje kataloğu") |
| Hepsi — güvenlik ve gizlilik | Sır ve kişisel veri yazılmaz (yollar `%USERPROFILE%`, `%LOCALAPPDATA%`, `%APPDATA%` biçiminde); klonun `.git/config`'i açılmaz; `serena_config.yml` okunmaz, yazılmaz; kişisel tarayıcıya dokunulmaz; telemetri kapalı | — |

## 4. Bilinen tuzaklar

Yalnız Bölüm 3'te ders olarak yer almayan tuzaklar; oradaki dersler burada yinelenmez.

| Tuzak | Ne oldu | Yerine ne |
| --- | --- | --- |
| Kancada şemada olmayan alan | Olay kaydı yok; risk: şemada olmayan alan taşıyan kanca sessizce düşebilir (`doğrulanmalı`) | Alan şemadan doğrulanır; kancanın koştuğu günlükte ölçülür |
| Kurucular artık bırakıyor | Yedek dosyaları, önbellek, kısayol | Atık temizliği aşaması ve `temizle.mjs` |
| Türkçe dosya adı elle yazıldı | Kısayol adında karakter bozuldu | Kısayol araçla üretilir |

Bulguların kimlikli ve kanıtlı hâli yerel bulgu dosyasındadır (Bölüm 5); kapatılmamış olanlar üründe `doğrulanmalı` etiketiyle taşınır — kalan maddelerin yayından önce işlenmesi karar bekliyor (Bölüm 6).

## 5. Süreç malzemesi — yerel kalır

| Yol | İçerik | Git durumu |
| --- | --- | --- |
| `md/superpowers/` | bir çalışmanın tasarım belgesi ve uygulama planları | yok sayılır (`.gitignore`: `/md/`) |
| `md/global-kurulum-bulgulari-*.md` | kurulum bulgu envanteri (kimlikli, kanıtlı) | yok sayılır |
| `.superpowers/` | görev defterleri, brifler, inceleme raporları, duraklatma kaydı | yok sayılır |
| `.serena/` | kod aracının proje yapılandırması | yok sayılır |

Sahip kararı (2026-12-19): "bunların takip edilmesine gerek yok". Kalıcı değer taşıyan her şey (karar, ölçülen değer, gerekçe) izlenen belgelere işlenir; işlenmeyen bulgu kaybedilmiş sayılır.

## 6. Yorum bekleyenler

1. Bölüm 3'teki dikkat noktaları ve dersler kısa ve anlaşılır mı; eksik ya da fazla var mı?
2. İlkelerin kapsamı ve sırası doğru mu?
3. Bulgu dosyasında kapatılmamış maddeler yayından önce ürüne `doğrulanmalı` olarak işlensin mi?
4. "Repo" terimi ürün belgelerine ve araçlara da taşınsın mı ([hedef belgesi, E-15](repo-hedefi-ve-ajan-davranisi.md))?
5. İ-09'un özgün anlatımı Ek A'da yok: eklenecek sahibin sözü var mı?

## Ek A — Sahibin özgün anlatımı (2026-12-19)

Sahibin kendi sözleriyle. Yalnız yazım ve noktalama düzeltildi; sözceler korundu; anlaşılmayan ya da bozuk taşınmış yerler köşeli ayraç içindeki `?` ile işaretli. Her paragraf ilgili ilkeyi gösterir.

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
