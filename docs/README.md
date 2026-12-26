# docs — repo sahibinin bakış defteri

Bu dizinde dört sürümlü belge (aşağıdaki ilk dört satır) ve izlenmeyen süreç/artefakt kayıtları durur; birbirine karışmaz.

| İçerik | Neyi ifade eder | Yer | Git | Kim okur |
| --- | --- | --- | --- | --- |
| **Hedef ve ajan davranışı — açıklama** | Kullanıcı `agents-tr init` ile kurulumu başlattığında ya da proje bölümü istemini ajana verdiğinde ajan neye kavuşur; ajanı ulaştırmak istediğimiz hedefler; her hedefe hangi araçla, neden o araçla ve nasıl ulaşıldığı; araçların birlikte çalışma sınırları; kurulum bilgi yolu; kapanan karışıklıklar ve açık borçlar. Kaynak değil, açıklama | [repo-hedefi-ve-ajan-davranisi.md](repo-hedefi-ve-ajan-davranisi.md) | izlenir | repo sahibi ve repoyu revize eden |
| **Repoyu şekillendirme ilkeleri** | Hangi belge neyi ifade eder; hedeflere giderken dikkat ettiğimiz noktalar ve çıkardığımız dersler; sahibin ilkeleri; bilinen tuzaklar; açık borçlar | [repo-ilkeleri.md](repo-ilkeleri.md) | izlenir | repoyu revize eden insan ve ajan |
| **Beş çekirdek aracın yapı-kullanım tablosu** | context7, Trail-Code, context-mode, Serena ve ripwire upstream yapılarından hangilerinin kullanıldığı/kullanılmadığı ve nedeni; geliştirme adayları | [arac-yapilari-kullanim-tablosu.md](arac-yapilari-kullanim-tablosu.md) | izlenir | repo sahibi ve repoyu revize eden |
| **ZCode ve Antigravity açık doğrulamaları** | OpenCode oturum analizinden çıkan düzeltmelerin ZCode ve Antigravity'de canlı doğrulanmamış maddeleri, test protokolü, oturumlara yapıştırılacak istem ve sonuç tablosu | [zcode-antigravity-dogrulama.md](zcode-antigravity-dogrulama.md) | izlenir | repo sahibi, ZCode ve Antigravity ajanları |
| Süreç malzemesi: bir çalışmanın tasarım/plan defterleri, kurulum bulgu dosyaları, denetim raporları, oturum kayıtları | Yalnız o çalışmayı yürütenin notları | `../md/` (`superpowers/`, `global-kurulum-bulgulari-*.md`, `denetim-*.md`), `../.superpowers/` | **yerel kalır** (`.gitignore`) | yalnız o çalışmayı yürüten |
| Araç artefaktları: Serena proje yapılandırması, Trail öğrenme kayıtları ve kod haritası, ripwire kalite istisna kaydı | Kurulu araçların bu makinedeki yerel durumu (`.ripwire_quality_acks`: gerekçeli kısa dönem churn kabulü) | `../.serena/`, `../.trail/`, `../graft/`, `../.ripwire_quality_acks` | **yerel kalır** (`.gitignore`) | ilgili araç ve makine |

**Sınır:** ajanların görev sırasında okuduğu kural dosyaları (`AGENTS-en.md` üzerinden her ajanın kural dosyası) ve kurulum protokolü (`KURULUM.md`) bu dizinde değildir; bu dizindeki belgeler hiçbir ajanın kural dosyasına yazılmaz. Ayrımın ölçütü: [repo-ilkeleri.md](repo-ilkeleri.md), Bölüm 1.

Sürümlü belgeler (`repo-ilkeleri.md`, `repo-hedefi-ve-ajan-davranisi.md`, `arac-yapilari-kullanim-tablosu.md`, `zcode-antigravity-dogrulama.md`) `araclar/dogrula.mjs` damga, README katalog satırı ve release tag denetimine dahildir; `docs/README.md` sürümsüz olduğu için kapsam dışıdır.
