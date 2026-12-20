---
description: "Reponun hedefi ve ajan davranışı — açıklama: kullanıcı README'deki hazır kurulum promptunu verdiğinde ajan neye kavuşur; ajanı ulaştırmaya çalıştığımız hedefler; her hedefe hangi araçla, neden o araçla ve nasıl ulaşıldığı; ayrıca revize edilecek yerler ve yorum bekleyenler. Kaynak değil, açıklamadır; ajanların okuduğu bir kural dosyası değildir."
version: "v202612200845"
---

# Reponun Hedefi ve Ajan Davranışı — Açıklama

> **Bu dosya neyi ifade eder:** kullanıcı `README.md`'deki hazır kurulum promptunu ("Aşağıdaki depoyu KURULUM.md protokolüne göre global kur: …") bir ajana verdiğinde o ajan neye kavuşur (kurulum varsayılan olarak yalnız o ajanın platformuna yapılır; `KURULUM.md` §0); **ajanı ulaştırmaya çalıştığımız hedefler** nelerdir; her hedefe **hangi araçla, neden o araçla ve nasıl** ulaşıldığı. Bunlara ek olarak Bölüm 4 revize edilecek yerleri, Bölüm 5 yorum bekleyenleri listeler.
> **Kaynak değil, açıklamadır.** Bunları repo yapar ya da yapması hedeflenir (bkz. Bölüm 3, Durum sütunu): ajanın kuralları ana kural dosyasında, araç sırası blokunda, kancalarda ve kurulum protokolünde yaşar. Görev başındaki ajan bu dosyayı okumaz; buradaki hiçbir cümle kural dosyasına yazılmaz.
> **Terim:** "repo" denir, "depo" denmez; tanımı [ilkeler belgesinin](repo-ilkeleri.md) başındaki Terim satırı verir.
> **Durum:** taslak — repo sahibinin yorumu bekleniyor (2026-12-19). "Durum" sütunu 2026-12-19 çalışma ağacını gösterir; çalışmalar commit edilmedi ve yayınlanmadı.

## 1. Reponun hedefi

Bu repo, ZCode, Antigravity ve OpenCode'da çalışan ajanların (1) uymak zorunda olduğu **ana kural dosyasını** ve (2) **kullanacağı araçları** — hangi soruda hangi araç, hangi sırada, makinede nasıl kurulmuş — tek kaynaktan sağlar; böylece ajan her makinede ve her projede **aynı şekilde, en yüksek verimle ve en yüksek kararlılıkla** çalışır.

Dayanak: sahip tanımı (2026-12-19) "ajanslarda kullanılan ana kural dosyası ve ajanların kullanacağı araçların nasıl olacağını şekillendiriyoruz"; [README — Hedef ve Birleşim](../README.md#hedef-ve-birleşim). Çözdüğü sorun: ajan başına ve makine başına farklı, eksik ya da çakışan kurulum; aynı kuralın farklı yerlerde farklı yazılması; "kuruldu" raporuna rağmen çalışmayan araç. Hedef dışı: VS Code (Copilot) kurulumu.

## 2. Prompt verildiğinde ajan neye kavuşur

Kurulumu yapan ajan `KURULUM.md` protokolünü uygular. İş bitince çalışan ajan şunları kullanır hâle gelir:

| Kazanım | Ne sağlar | Hangi hedefte | Reponun neresinde yaşar |
| --- | --- | --- | --- |
| Ana kural dosyası | doğru, güvenli, kanıtlı davranışın ölçütleri; öncelik sırası; onay sınırları | H-01, H-08 | her ajanın global kural dosyası: `AGENTS-en.md` (`AGENTS-tr.md`'nin birebir çevirisi) baytlarıyla başlar, ardından yönetilen bloklar gelir |
| Araç sırası | hangi soruda hangi aracın önce çağrılacağı — tek kaynak | H-02…H-08 | `01-yuklenecekler/arac-talimati.md` (kural bloku + köprü kancasıyla yeniden enjeksiyon) |
| Araçlar | her araç upstream'inin önerdiği kurulumla: MCP girdisi, resmî kanca, beceri | H-02…H-07, H-09 | `01-yuklenecekler/envanter.md`, `platformlar.md` |
| Yerel araç köprüsü | "araç var mı" kanıtını tek çağrıyla verir; değişiklik kapsamı aracının ve öğrenme kaydının yerel yüzeyini taşır | H-04, H-07, H-08 | `araclar/yerel/` |
| Doğrulayıcı ve temizleyici | "kuruldu"nun ölçülmesi; atık temizliği; kaldırma listesi | H-10 | `araclar/dogrula.mjs`, `araclar/temizle.mjs` |
| İsteğe bağlı katman | opsiyonel paketler, proje bölümleri, CLI alt ajanları (yalnız kullanıcı isterse) | H-11, H-12 | `02-opsiyoneller/`, `04-cli-alt-ajanlar/`, numaralı bölümler |

## 3. Ajanı ulaştırmak istediğimiz hedefler ve araçların gerekçesi

Her satır bir hedefi, onun için seçilen aracı, seçim gerekçesini ve kullanılış biçimini anlatır. Ortak amaç, ajanın bu araçların alışılmış birkaç çağrısıyla yetinmeyip tüm işlevsel yetenekleriyle kendini üst seviyeye taşımasıdır ([ilkeler](repo-ilkeleri.md), İ-04). "Nasıl kullanır" sütunu kullanılış biçiminin özetidir; kuralın kendisi ürün tarafında yaşar (araç sırası bloku, `KURULUM.md`) ve kural değişince bu sütun da güncellenir. Araç değişince yalnız "Araç" sütunu eskir; hedef ve gerekçesi kalır. Aynı hedefe giden ikinci bir yüzey açılmaması repoyu geliştirenin kuralıdır, ajanın değil ([ilkeler](repo-ilkeleri.md), İ-03).

| No | Hedef — ajan ne olmalı | Araç | Neden bu araç | Nasıl kullanır (özet; kural ürün tarafında) | Durum |
| --- | --- | --- | --- | --- | --- |
| H-01 | Doğru, güvenli ve kanıtlı davranır; "en mükemmel" gerekçesiyle bu sıra bozulmaz | ana kural dosyası (anayasa) | öncelik sırası tek yerde durur: doğruluk > güvenlik > kanıt > kararlılık > performans > token | kanıtsız iddia etmez; onay gereken işte durur ve sorar | tamam |
| H-02 | Uydurmaz: doğrusu kullanılan sürümün dokümanından gelir; ama öğrenme sınırlıdır, özetlenir, kaydedilir; bağlam gereksiz şişmez | sürüm duyarlı doküman aracı (bugün context7) | model bilgisi eskir; sürümüyle doğrulanan doküman güvenilir tek kaynak | sürümü sorguya geçirir; karar verecek yere bakar; öğrendiğini özetler ve kaydeder; aynı konuyu yeniden sorgulamaz | kural tamam; hafıza kaydının canlı denemesi bekliyor |
| H-03 | Repoya yöneldiği yerden bakar: harita, kod arama, çağrı zinciri — grep'ten ve dosya açmadan önce | kod aracı (Trail; resmî `trail mcp`, 6 araç) | yapı ve ilişkiyi grafikten verir; elle tarama bağlamı yakar ve yerini şaşırtır | yeni repoda önce harita; dosya açmadan önce kod arama; derin çağrı zincirinde izleme | makinede tamam; yalnız indeksli repoda ve çalışma dizini repo köküyken görünür; bu repoda indeks yasak → 0 araç (2026-12-19 ölçümü) |
| H-04 | Cerrahi değişiklik: doğru dosyalar, dar etki alanı, seçili testler, commit öncesi kalite kapısı | değişiklik kapsamı aracı (ripwire: CLI + 16 beceri) | değişikliği etkilenen yerlerle sınırlar; "nereden başlamalı"yı grafik yanıtlar | değişiklik öncesi kod arama; etki alanı; test seçimi; commit/PR öncesi kapı | makinede tamam |
| H-05 | Sembolleri kesin bulur; referansları görür; güvenli yeniden adlandırır ve düzenler | dil sunucusu aracı (Serena) | metin araması sembolün nerede tanımlandığını şaşırtır; dil sunucusu kesin bilir | proje etkinleştirilir; sembol, özet, referans ve sembolik düzenleme | taze süreçte tamam (`serena project health-check`, 2026-12-19); `.mjs` repoda `language_servers: [typescript]` ve yeni oturum şartı `KURULUM.md`'de |
| H-06 | Komutları tek kapıdan gider; büyük çıktı bağlamın dışında kalır; sayı ve hash komutla doğrulanır | komut aracı (fastsh) + bağlam aracı (context-mode) | kalıcı süreç gecikmeyi kaldırır, kanca kabuğa düşüşü engeller; ham çıktı odağı kaybettirir | Windows'ta komutlar `run`, `run_batch`, `session`; büyük çıktı sandbox'ta işlenir, özet gelir | makinede tamam; kancaların birlikte çalışması yeni oturumda ölçülecek |
| H-07 | Kararları, elenen yolları ve tuzakları zaman etiketli kaydeder; aynı hatayı ikinci kez araştırmaz | hafıza politikası + kod aracının öğrenme kaydı (Trail learnings; yerel araç köprüsü `not`, `kontrol`) | kayıt koda bağlı ve zaman damgalıysa yeniden bulunur | birim bitince kısa kayıt; commit öncesi kontrol | köprü kopyası makinede; canlı deneme bekliyor |
| H-08 | Aracı yoksa durur ve onay ister; kendiliğinden zayıf araca düşmez; "araç yok" bahanesi komutla kanıtlıdır | yerel araç köprüsü (`yerel_durum`) + anayasa 4.8 | sessiz düşüş en pahalı hatadır | görev başında yalnız dokunacağı araçları doğrular; `yok` ise durur | tamam; hazırlık işlevi ölçer ve yönlendirme verir (`yerel_durum.hazirlik.yonlendirme`); düşüş ilkesi talimatta (`arac-talimati.md`); oturum içi ölçüm yeni oturumda |
| H-09 | Araçlar birlikte çalışır; hiçbiri diğerini engellemez; yönlendiren kancalar ajanı durdurmaz | kanca karar matrisi (`arac-rolleri.md`) | aynı olayda birden çok kanca farklı koşullara karar verebilir | her ret mesajı çalışan bir yönlendirme taşır; uyum yeni oturumda ölçülür | metin tamam; ölçüm bekliyor |
| H-10 | Ajan her makinede aynı yapıyla çalışır; "kuruldu" raporu işlevin kanıtıdır | yazıcılar, doğrulayıcı, kurulum manifesti | elle kurulum makine başına farklı sonuç verir | kuralı `KURULUM.md`'dedir; burada yalnız sonucu anlatıyoruz | yazıcılar hazır; makineye uygulama ve yeni oturum ölçümü bekliyor |
| H-11 | *(isteğe bağlı)* İkinci görüş ve paralel iş için makinede kurulu başka kodlama ajanlarını kullanır | CLI alt ajanları (`04-cli-alt-ajanlar/`) | bağımsız bir modelin bakışı kör noktaları gösterir | kurulu CLI'ler bulunur; başsız ve salt okunur koşu; sonuç ikinci görüş olarak sunulur | tasarımda; onay bekliyor |
| H-12 | *(isteğe bağlı)* Proje bazlı araçları yalnız çalıştığı projeye kurar | numaralı proje bölümleri + `proje-kur` | global kurulmaması gereken araçlar vardır | bölüm linki + "kur" → katalog ve paket üzerinden proje içine | tamam |

## 4. Üst üste binmiş eski yapılar — revize edilecek yerler

2026-12-19 çalışmasında saptananlar. "Yapıldı" olanlar çalışma ağacında düzeltildi, henüz yayınlanmadı. Bu liste, belgeler onaylandıktan sonra yapılacak revizyonun haritasıdır.

| No | Eski yapı | Durum | Karar bekleyen |
| --- | --- | --- | --- |
| E-01 | Ürün belgeleri **10 platform** taşıyor (DeepSeek Harness, ZCode, Antigravity, OpenCode, VS Code/Copilot, Qoder, WorkBuddy, Cline, Codex, Gemini CLI); dört farklı tarihe ait ölçüm notu yan yana | dokunulmadı | Bu çalışmanın hedefi 3 ajan. Diğer 7 platform silinsin mi, "doğrulanmalı / arşiv" diye ayrılsın mı, kalsın mı? (En büyük kalem.) |
| E-02 | Yerel araç köprüsü, ana kod aracının işini kopyalıyordu (harita, çağrı zinciri) | yapıldı: köprüdeki `trail` aracı yalnız öğrenme taşıyor | — |
| E-03 | Kanca denetimi ad'a (araç adına) dayalı yasak listesiydi | yapıldı: kanca karar matrisi; 2026-12-19: zorlama kancaları açılıştan sonra eklendiği için oturumda koşmadı (yeniden başlatma şartı `KURULUM.md` madde 14) | — |
| E-04 | Proje kurulum komutu envanterde eski bayraklarla, protokolde upstream varsayılanıyla | yapıldı | Öğrenme kapsamı (`--team` / `--just-me`) nerede sorulsun? |
| E-05 | "ZCode şemaları erteler" iddiası ölçümle çelişiyordu | yapıldı: 2026-12-20 canlı oturumda MCP araç şemaları ertelenmiş listelendi ve araç aramasıyla yüklendi; erteleme notu talimata geri eklendi, `--duzen-kapisi` ripwire/trail/context-mode MCP çağrılarını da kapsar | — |
| E-06 | Zaman aşımı değerleri altı belgede elle yazılıydı; iki değer birbirinden farklıydı | yapıldı: tarif tablosuna bağlandı | — |
| E-07 | Yapılandırma yazımı için hem elle adımlar hem araç talimatı yan yana duruyor | dokunulmadı | Araç tek yol olsun mu; araç çalışmazsa diye elle yol kalsın mı? |
| E-08 | Hazır kurulum metni iki kopya (README ve protokol) | bayt eşit; iki kopya duruyor | Tek kopyaya indirilsin mi? |
| E-09 | `docs/agents/` altında İngilizce "mühendislik becerisi" yapılandırması (3 dosya) — bu repoyu inceleyen ajanlara yönelik | dokunulmadı | Bu iki belgeyle ilişkisi ne; geçerli mi? |
| E-10 | Ana kural dosyasının uzunluk sınırı dolu (23.880 / 24.000 kod noktası) | — | Yeni ajan kuralı ancak sıkıştırarak sığar; kural yerine araç mı? |
| E-11 | Araç sırası metninin Türkçe ve İngilizce bölümleri birebir karşılamıyor: Türkçede dört konu fazladan (okuma/arama tercihi, proje bazlı kurulum, eşik, kod modu) | kısmen: merdiven ve düşüş ilkesi iki dilde aynı; kalan dört konu yalnız Türkçede | Hangisi esas? |
| E-12 | Yayın özetinde (`llms`) eski kararlar duruyordu; iki araç yayın listesinde yoktu | yapıldı | — |
| E-13 | Doğrulama ölçütlerinin bir kısmı kurulum oturumu içinde doğrulanamıyor; işlev testi adımı yok | kısmen: yeni oturumda doğrulama ve kapanış ölçümü (`olcum.mjs --kapanis`) talimatta | İşlev testi listesi tanımlanmalı |
| E-14 | VS Code: protokolde platform olarak var, sahip kararında hedef dışı | dokunulmadı | E-01'in parçası |
| E-15 | "Depo" terimi ürün belgelerinde ve araçlarda (README ≈ 40, `KURULUM.md` 20, `01-yuklenecekler` 22, `araclar` ≈ 120 geçiş; kod tanımlayıcıları dâhil); sahip "repo" diyor | yalnız bu iki belge düzeltildi | Terim tüm üründe "repo" yapılsın mı; kod tanımlayıcı adları dâhil mi? |
| E-16 | Bölüm numaraları metne elle yazılmıştı; iki kaydırmadan sonra başlıklar ve bağımlılık tablosu geride kalmıştı; `linkler.md` denetimi 15. dizinde atlanacaktı | yapıldı: 04–14 → 05–15 kaydırıldı, kaymalar düzeltildi, aralık ifadeleri numarasız yapıldı | — |
| E-17 | Yeni opsiyonel paket `04-cli-alt-ajanlar/` (kurulu kodlama ajanı CLI'leri başsız alt ajan olarak) | dizin, kapsam ve dokümantasyon bağlantıları yapıldı | mekanizma tasarımının onayı |
| E-18 | Bu belgede "kurulum ajanının davranış sözleşmesi" tablosu duruyordu: kurallar zaten `KURULUM.md`'de yaşar, açıklama belgesine ait değildi; dersi [ilkeler](repo-ilkeleri.md) Bölüm 1'de | yapıldı: kaldırıldı; hedef tablosu (Bölüm 3) geldi | — |

## 5. Yorum bekleyenler

1. Hedef tablosu (Bölüm 3) ajanı ulaştırmak istediğiniz yeri anlatıyor mu; eksik ya da fazla hedef, yanlış araç gerekçesi var mı?
2. E-01: 10 platform ve 3 ajan — hangisi kalsın?
3. E-15: "depo" → "repo" tüm üründe yapılsın mı?
4. Bu belge onaylandıktan sonra yeri ve statüsü: kalıcı yer burası mı?
