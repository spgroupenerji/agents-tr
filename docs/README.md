# docs — repo sahibinin bakış defteri

Bu dizinde iki tür izlenen içerik durur; birbirine karışmaz. Süreç malzemesi burada değildir.

| İçerik | Neyi ifade eder | Yer | Git | Kim okur |
| --- | --- | --- | --- | --- |
| **Hedef ve ajan davranışı — açıklama** | Kullanıcı README'deki hazır kurulum promptunu verdiğinde ajan neye kavuşur; ajanı ulaştırmak istediğimiz hedefler; her hedefe hangi araçla, neden o araçla ve nasıl ulaşıldığı; ayrıca revize edilecek yerler ve yorum bekleyenler. Kaynak değil, açıklama | [repo-hedefi-ve-ajan-davranisi.md](repo-hedefi-ve-ajan-davranisi.md) | izlenir | repo sahibi ve repoyu revize eden |
| **Repoyu şekillendirme ilkeleri** | Hangi belge neyi ifade eder; hedeflere giderken dikkat ettiğimiz noktalar ve çıkardığımız dersler; sahibin ilkeleri; bilinen tuzaklar | [repo-ilkeleri.md](repo-ilkeleri.md) | izlenir | repoyu revize eden insan ve ajan |
| Mühendislik becerisi yapılandırması (alan dokümanları, sorun takibi, triage etiketleri) | Bu repoyu inceleyen becerilerin yapılandırması | `agents/` | izlenir | bu repoyu inceleyen beceriler |
| Süreç malzemesi: bir çalışmanın tasarım/plan defterleri, kurulum bulgu dosyaları, oturum defterleri | Yalnız o çalışmayı yürütenin notları | `../md/` (`superpowers/`, `global-kurulum-bulgulari-*.md`), `../.superpowers/` | **yerel kalır** (`.gitignore`) | yalnız o çalışmayı yürüten |

**Sınır:** ajanların görev sırasında okuduğu kural dosyaları (`AGENTS-en.md` üzerinden her ajanın kural dosyası) ve kurulum protokolü (`KURULUM.md`) bu dizinde değildir; bu dizindeki belgeler hiçbir ajanın kural dosyasına yazılmaz. Ayrımın ölçütü: [repo-ilkeleri.md](repo-ilkeleri.md), Bölüm 1.

Bu dizin damga denetimi dışındadır (`araclar/dogrula.mjs`); iki bakış belgesi yine de sürüm damgası ve README katalog satırı taşır.
