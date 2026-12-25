---
description: "SP GROUP ajan anayasası reposunun giriş belgesi: birleşim, belge kataloğu, ajanla kurulum, platform desteği, sürümleme ve doğrulama."
version: "v202612260226"
---

# SP GROUP Ajan Anayasası (AGENTS-tr)

SP GROUP projelerinde ajan davranışını sabitleyen Türkçe anayasa. Anayasa Türkçe kaynakta (`AGENTS-tr.md`) tanımlanır, birebir İngilizce çevirisi (`AGENTS-en.md`) global kurulumda kullanılır; sürekli aktif çekirdek `01-yuklenecekler/`, global kurulumda üç seçenekle sunulan opsiyonel paketler `02-opsiyoneller/`, proje bazlı yüklenecek araçlar `03`, `05`–`12` proje dizinlerinde, insan referansı dokümantasyon ise `15-dokumantasyon/` dizininde sürümlenir. `docs/` repoyu şekillendirme ilkeleri, hedef ve ajan davranışı açıklaması, beş araç tablosu ve ZCode/Antigravity açık doğrulama dosyasıdır; sürümlü belgeleri damga/katalog/tag denetimine dahildir (`docs/README.md` sürümsüz kapsam dışı). İzlenmeyen `md/` dizini kullanıcının araştırma defteridir (`.gitignore` kapsamında, denetim dışı). Sürüm damgası, katalog ve release tag'i bu repoda birlikte tutulur. Ajan platformları anayasayı oturum bağlamına yükler; repo, anayasanın ve yardımcı belgelerin sürümlü kaynağıdır.

> **Bu repoyu revize ediyorsan** (insan ya da ajan): önce [repo ilkeleri](docs/repo-ilkeleri.md) ve [hedef ve ajan davranışı açıklaması](docs/repo-hedefi-ve-ajan-davranisi.md) okunur — ajanı ulaştırmak istediğimiz hedefler, araçların gerekçesi ve repoyu geliştirirken dikkat edilen noktalar; ajanların okuduğu kural dosyaları değildir. Terim: belgelerde "repo" denir, "depo" denmez.

## Kurulum komutları

> **Varsayılan:** Bir bölüm linki verilip "kur" dendiğinde kurulum **proje bazlıdır**. Ajan hedef proje dizinini (kullanıcı vermediyse çalışma dizinini) `--proje <dizin>` ile kullanır; global yapılandırmaya, `~/.agents/skills` köküne ve global CLI dizinine yazmaz. Hedef proje dizini ve bölüm ayarları eksikse tek soruda istenir; açık istem onaydır, yalnız güncelleme, silme, artık adayı ya da kullanıcı içeriği taşıyan dosyaya dokunma ayrı açık onay ister. Global kurulum yalnız kullanıcı açıkça **"global kur"** dediğinde ve yalnız `01-yuklenecekler/` çekirdeği ile `02-opsiyoneller/` seçimi için yapılır. `03`, `05`–`12` bölümlerinin global kurulum yolu yoktur.

### 1. Global kurulum (bir kez)

`https://github.com/spgroupenerji/agents-tr` reposunu [KURULUM.md](KURULUM.md) protokolüyle kur. Kopyala-yapıştır:

```text
Aşağıdaki repoyu KURULUM.md protokolüne göre global kur:

Repo: https://github.com/spgroupenerji/agents-tr
Sürüm: uzak repodaki en yeni vYYYYMMDDHHMM etiketi (ben ayrıca vermediysem)

Erişim: terminal/git varsa arama motoruna başvurmadan repoyu geçici dizine etiketli sığ klonla (`git clone --depth 1 --branch <damga> <repo> <dizin>`; sparse/partial yok) ve klondaki KURULUM.md'yi uygula; yoksa https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/llms-full.txt üzerinden oku.

Kapsam: yalnız 01-yuklenecekler çekirdeği ve 02-opsiyoneller seçimi (hepsini kur / hiçbirini kurma / seçimli kur). 03, 05–12 proje kataloglarını kurma; 13-14 referans havuzlarını okuma; 15-dokumantasyon'u yalnız resmî doküman bağlantısı bulmak için kullan, kurma; hiçbirini global yapılandırmaya ekleme.

Akış: önkoşul -> mevcut kurulumu ve sürümleri denetle -> kurulu ajanlar -> tek turda sorular (kapsam, yedek, repoda olmayan öğeler, Chrome, kısayol, 02-opsiyoneller, Python) -> etkin platform ve plan -> onay -> uygula (araçlar önce, yapılandırma en son) -> dogrula --cevre + yerel-araclar --kendini-dene -> yeniden başlatma sonrası ajan içi doğrulama -> atık temizliği. Plan onaylanmadan hiçbir dosyaya yazma.

Temizlik: envanter dışı MCP/beceri adaylarını ve kırık bağlantıları finalde listele ve "yedekleyip kaldır / tamamen sil / hepsi dursun / numarayla seç" diye sor; kendiliğinden silme. Kurulumun ürettiği atıkları (geçici dizin, önbellek, test günlüğü, gereksiz yedek) temizle ve raporla.

Bağlayıcı sınırlar: KURULUM.md §0'daki güncel kararlı sürüm, kapalı telemetri, Chrome, Trail-Code/ripwire, context-mode, beceri tek kök ve harici dizin yasağı kuralları ile §10'daki güvenlik sınırları aynen uygulanır.

Raporu Türkçe ver: platform, etiket/commit, kural dosyası, yedek, kurulan/güncellenen/atlanan/hatalı satırlar, "şu anda çalışmıyor", upstream kaynakları, temizlenen atık, envanterde güncellenecekler; secret ve kişisel veri yok.
```

Bu kurulum `proje-kur` çalışma zamanını ve katalog altyapısını `~/.agents/agents-tr/` altına bırakır; bölüm araçlarını kurmaz. İşletim sistemine özgü `çekirdek-windows` satırları yalnız Windows 10/11'de kurulur; diğer işletim sistemlerinde atlanır.

### 1.1 Kalıcı klon ve `agents-tr` CLI (önerilen güncelleme yolu)

İlk kurulumdaki platform/Chrome/opsiyonel seçimleri ve global araç/skill paketleri KURULUM §Aşama 3 ile bir kez tamamlandıktan sonra, aynı makinedeki tekrarlanan güncellemeler ajan promptu yerine deterministik CLI ile yapılır:

```bash
# İlk bootstrap: etiketli kalıcı klon (~/.agents/agents-tr-repo), agents-tr komutu ve ilk sync
npx -y --package=github:spgroupenerji/agents-tr#<damga> agents-tr init --platform zcode,antigravity,opencode --proje <proje-dizini>

# Sonraki güncellemeler
git -C ~/.agents/agents-tr-repo fetch --tags --prune origin   # sync bunu kendisi de yapar
agents-tr sync --check    # yazmadan plan
agents-tr sync            # etiketli kaynağı çek, runtime/configleri yaz, doğrula
agents-tr status          # salt okunur sapma raporu
agents-tr doctor          # dogrula --cevre
```

`init` kalıcı klonu seçilen etikete açar, `curl`/geçici klon tekrarını kaldırır ve `npm link` ile `agents-tr` komutunu kurar. `sync` kaynak depoyu temizken ve yalnız etiketten çalıştırır; runtime dosyalarını atomik kopya + SHA-256 ile yeniler, `ajan-yaz.mjs`, `serena-proje.mjs` ve `beceri-uyarla.mjs` yazıcılarını çağırır, `surum.txt` ve son olarak `dogrula --cevre` doğrulamasını yapar; hata halinde dokunduğu dosyaları yedekten geri yükler. Global araç/skill paketlerinin ilk kurulumu (npm/uv/ikili/beceriler) bu komutun kapsamı dışındadır; onlar KURULUM Aşama 3'ün işidir. Hedef ortam: otomatik platformlar ZCode, Antigravity ve OpenCode; işletim sistemleri Windows, Linux ve macOS (Node.js + git); sürüm ilkesi en güncel kararlı, kilit dosyası yok.

### 2. Proje bölümü (03, 05–12)

Proje dizininde ajanına aşağıdaki bloklardan **yalnız birini** olduğu gibi yapıştır. Her blok kendi başına tamdır; etkin platformu, etiketli kaynağı, ortak altyapı denetimini/kurulumunu, güncelleme ve artık sorusunu taşır. Bloktaki `<damga>` uzak repodaki en yeni `vYYYYMMDDHHMM` etiketiyle, `<etkin platform>` `zcode|antigravity|opencode|dsh` değeriyle değiştirilir. Katmanlı bölümler: web arayüzü projeleri 08 + 09, kod tabanlı video projeleri 09 + 10 kurar.

#### 03 Obsidian

```text
Şu bölümün araçlarını yalnız kullanıcının belirttiği proje dizinine (belirtmediyse çalışma dizinine) kur, global kurma; etkin platformu belirle (belirsizse sor), komutlara `--platform <etkin platform>` ekle. Hedef proje dizini ve bölüm ayarları (03-obsidian için kasa dizini ve proje adı) eksikse tek soruda iste; bu istem açık kurulum talimatıdır, planı kısa özetleyip uygula. Yalnız güncelleme, artık adayı, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma varsa açık onay al.
Repo: https://github.com/spgroupenerji/agents-tr · Sürüm: uzak repodaki en yeni vYYYYMMDDHHMM etiketi (ayrıca vermediysem; `<damga>` yerine yaz) · KURULUM: https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/KURULUM.md
Ortak altyapı: ~/.agents/agents-tr/surum.txt içeriği `<damga>` ile eşit değilse ya da ~/.agents/agents-tr/proje-kur.mjs, skills-yukle.mjs, proje-kur/katalog.json yoksa KURULUM.md Aşama 3b'deki proje-kur altyapısını (proje-kur.mjs, skills-yukle.mjs, olcum.mjs, proje-kur/) global kural/MCP/beceri yazmadan etiketli kaynaktan ~/.agents/agents-tr/ altına kopyala ve surum.txt'e `<damga>` yaz. Mevcut proje kayıtlarını `node ~/.agents/agents-tr/proje-kur.mjs durum --proje . --platform <etkin platform>` ve `node ~/.agents/agents-tr/proje-kur.mjs plan <ad> --proje . --platform <etkin platform>` ile denetle; hedef proje dizini çalışma dizini değilse `proje-kur` ve `skills-yukle` komutlarında `--proje <dizin>` kullan, `kanca.mjs` komutlarında betik yolunu `<proje dizini>/.agents/obsidian/kanca.mjs` yap. Plana hedef dizinleri, adımları, doğrulamayı ve varsa güncelleme/artık adaylarını yaz; güncelleme, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma gerekiyorsa açık onay al, aksi hâlde bu istem onaydır.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar) ve ~/.agents/agents-tr/proje-kur/paketler/obsidian.json. Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur obsidian-hafiza --proje . --platform <etkin platform>` ile kur; mevcut kayıt güncellenecekse plana yazıp açık onay al ve `--guncelle` ekle; `dislananlar` satırını gerekçesiyle atla. Katalog kaydı beceriyi kopyalamıyor; beceriler paketten gelir. Kanca kurulumu ZCode'da `.zcode/config.json`, Antigravity'de `.agents/hooks.json` yazar; ZCode ilk kullanımda Settings → Hooks incelemesini, Antigravity çalışma alanı güven onayını ister (plana yaz). OpenCode/DSH'de kanca yazılmaz; AGENTS.md kuralı ve `node .agents/obsidian/kanca.mjs --baglam` / `--istem-stdin` (görev metni standart girdide) elle kullanılır. Kurulumdan sonra kasa yolu ve proje eşlemesi `node .agents/obsidian/kanca.mjs --ayarla --kasa "<kasa dizini>" --proje-adi "<proje adı>"` ile yazılır (kasa ayrı Obsidian/Git deposudur, `hafiza/INDEKS.md` içermelidir; `.agents/obsidian/yerel.json` makineye özel `.gitignore` dışı, `.agents/obsidian/proje.json` depoya eklenebilir; eski `.agents/obsidian/ayar.json` geriye uyumlu desteklenir), `node .agents/obsidian/kanca.mjs --baslat` kasada `01_calisma/<proje>/KONU.md` dosyasını oluşturur, `node .agents/obsidian/kanca.mjs --durum` kasa yolunu, proje eşlemesini ve sayfa doluluğunu doğrular. Proje iş çıktıları (kod, video vb.) proje dizininde kalır; kasa yalnız kalıcı kural/tercih ve proje kararlarını (`hafiza/*.md`, `01_calisma/<proje>/KONU.md`) tutar, kasa içeriği proje reposuna kopyalanmaz. Kanca kasa içinde yalnız tanımlı `hafiza/` sayfalarını (INDEKS, PROFIL, BECERI-DISIPLINI, MEDYA-VE-MARKA, PLATFORMLAR) ve aktif `01_calisma/<proje>/KONU.md` dosyasını okur.
Yalnız pakette olan satır ya da katalog kaydının kapsamadığı beceri varsa, katalog kaydından sonra `node ~/.agents/agents-tr/skills-yukle.mjs yukle obsidian --proje . --kuru-calisma` ile kurulacak becerileri plana yaz; aynı komutu `--kuru-calisma` olmadan, mevcut kayıt varsa açık onay alıp `--guncelle` ekleyerek hedef proje dizininde çalıştır. Paket bütünü kurulur, katalogla kurulmuş ve yönetilmeyen beceriler atlanır, paket uyarıları raporlanır. Pakette olup katalog kaydıyla kurulmayan beceri yoksa (paket-only satır yoksa) paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/03-obsidian/linkler.md
```

#### 05 Bağımsız ve içerik araçları

```text
Şu bölümün araçlarını yalnız kullanıcının belirttiği proje dizinine (belirtmediyse çalışma dizinine) kur, global kurma; etkin platformu belirle (belirsizse sor), komutlara `--platform <etkin platform>` ekle. Hedef proje dizini ve bölüm ayarları (03-obsidian için kasa dizini ve proje adı) eksikse tek soruda iste; bu istem açık kurulum talimatıdır, planı kısa özetleyip uygula. Yalnız güncelleme, artık adayı, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma varsa açık onay al.
Repo: https://github.com/spgroupenerji/agents-tr · Sürüm: uzak repodaki en yeni vYYYYMMDDHHMM etiketi (ayrıca vermediysem; `<damga>` yerine yaz) · KURULUM: https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/KURULUM.md
Ortak altyapı: ~/.agents/agents-tr/surum.txt içeriği `<damga>` ile eşit değilse ya da ~/.agents/agents-tr/proje-kur.mjs, skills-yukle.mjs, proje-kur/katalog.json yoksa KURULUM.md Aşama 3b'deki proje-kur altyapısını (proje-kur.mjs, skills-yukle.mjs, olcum.mjs, proje-kur/) global kural/MCP/beceri yazmadan etiketli kaynaktan ~/.agents/agents-tr/ altına kopyala ve surum.txt'e `<damga>` yaz. Mevcut proje kayıtlarını `node ~/.agents/agents-tr/proje-kur.mjs durum --proje . --platform <etkin platform>` ve `node ~/.agents/agents-tr/proje-kur.mjs plan <ad> --proje . --platform <etkin platform>` ile denetle; hedef proje dizini çalışma dizini değilse `proje-kur` ve `skills-yukle` komutlarında `--proje <dizin>` kullan, `kanca.mjs` komutlarında betik yolunu `<proje dizini>/.agents/obsidian/kanca.mjs` yap. Plana hedef dizinleri, adımları, doğrulamayı ve varsa güncelleme/artık adaylarını yaz; güncelleme, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma gerekiyorsa açık onay al, aksi hâlde bu istem onaydır.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar). Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Bu bölümde kurulum seçimlidir; `hepsini kur` seçeneği yoktur ve varsayılan hiçbirini kurmamaktır. Kullanıcının açıkça seçtiği katalog kaydını `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje . --platform <etkin platform>` ile kur; mevcut kayıt güncellenecekse plana yazıp açık onay al ve `--guncelle` ekle; `dislananlar` satırını gerekçesiyle atla. Bu bölümde paket-only satır yok; paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/05-bagimsiz-ve-icerik-araclari/linkler.md
```

#### 06 Oyun geliştirme

```text
Şu bölümün araçlarını yalnız kullanıcının belirttiği proje dizinine (belirtmediyse çalışma dizinine) kur, global kurma; etkin platformu belirle (belirsizse sor), komutlara `--platform <etkin platform>` ekle. Hedef proje dizini ve bölüm ayarları (03-obsidian için kasa dizini ve proje adı) eksikse tek soruda iste; bu istem açık kurulum talimatıdır, planı kısa özetleyip uygula. Yalnız güncelleme, artık adayı, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma varsa açık onay al.
Repo: https://github.com/spgroupenerji/agents-tr · Sürüm: uzak repodaki en yeni vYYYYMMDDHHMM etiketi (ayrıca vermediysem; `<damga>` yerine yaz) · KURULUM: https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/KURULUM.md
Ortak altyapı: ~/.agents/agents-tr/surum.txt içeriği `<damga>` ile eşit değilse ya da ~/.agents/agents-tr/proje-kur.mjs, skills-yukle.mjs, proje-kur/katalog.json yoksa KURULUM.md Aşama 3b'deki proje-kur altyapısını (proje-kur.mjs, skills-yukle.mjs, olcum.mjs, proje-kur/) global kural/MCP/beceri yazmadan etiketli kaynaktan ~/.agents/agents-tr/ altına kopyala ve surum.txt'e `<damga>` yaz. Mevcut proje kayıtlarını `node ~/.agents/agents-tr/proje-kur.mjs durum --proje . --platform <etkin platform>` ve `node ~/.agents/agents-tr/proje-kur.mjs plan <ad> --proje . --platform <etkin platform>` ile denetle; hedef proje dizini çalışma dizini değilse `proje-kur` ve `skills-yukle` komutlarında `--proje <dizin>` kullan, `kanca.mjs` komutlarında betik yolunu `<proje dizini>/.agents/obsidian/kanca.mjs` yap. Plana hedef dizinleri, adımları, doğrulamayı ve varsa güncelleme/artık adaylarını yaz; güncelleme, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma gerekiyorsa açık onay al, aksi hâlde bu istem onaydır.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar) ve ~/.agents/agents-tr/proje-kur/paketler/oyun.json. Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje . --platform <etkin platform>` ile kur; mevcut kayıt güncellenecekse plana yazıp açık onay al ve `--guncelle` ekle; `dislananlar` satırını gerekçesiyle atla.
Yalnız pakette olan satır varsa `node ~/.agents/agents-tr/skills-yukle.mjs yukle oyun --proje . --kuru-calisma` ile kurulacak becerileri plana yaz; aynı komutu `--kuru-calisma` olmadan, mevcut kayıt varsa açık onay alıp `--guncelle` ekleyerek hedef proje dizininde çalıştır. Paket bütünü kurulur, katalogla kurulmuş ve yönetilmeyen beceriler atlanır, paket uyarıları raporlanır. Pakette olup katalog kaydıyla kurulmayan beceri yoksa (paket-only satır yoksa) paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/06-oyun-gelistirme/linkler.md
```

#### 07 Tersine mühendislik

```text
Şu bölümün araçlarını yalnız kullanıcının belirttiği proje dizinine (belirtmediyse çalışma dizinine) kur, global kurma; etkin platformu belirle (belirsizse sor), komutlara `--platform <etkin platform>` ekle. Hedef proje dizini ve bölüm ayarları (03-obsidian için kasa dizini ve proje adı) eksikse tek soruda iste; bu istem açık kurulum talimatıdır, planı kısa özetleyip uygula. Yalnız güncelleme, artık adayı, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma varsa açık onay al.
Repo: https://github.com/spgroupenerji/agents-tr · Sürüm: uzak repodaki en yeni vYYYYMMDDHHMM etiketi (ayrıca vermediysem; `<damga>` yerine yaz) · KURULUM: https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/KURULUM.md
Ortak altyapı: ~/.agents/agents-tr/surum.txt içeriği `<damga>` ile eşit değilse ya da ~/.agents/agents-tr/proje-kur.mjs, skills-yukle.mjs, proje-kur/katalog.json yoksa KURULUM.md Aşama 3b'deki proje-kur altyapısını (proje-kur.mjs, skills-yukle.mjs, olcum.mjs, proje-kur/) global kural/MCP/beceri yazmadan etiketli kaynaktan ~/.agents/agents-tr/ altına kopyala ve surum.txt'e `<damga>` yaz. Mevcut proje kayıtlarını `node ~/.agents/agents-tr/proje-kur.mjs durum --proje . --platform <etkin platform>` ve `node ~/.agents/agents-tr/proje-kur.mjs plan <ad> --proje . --platform <etkin platform>` ile denetle; hedef proje dizini çalışma dizini değilse `proje-kur` ve `skills-yukle` komutlarında `--proje <dizin>` kullan, `kanca.mjs` komutlarında betik yolunu `<proje dizini>/.agents/obsidian/kanca.mjs` yap. Plana hedef dizinleri, adımları, doğrulamayı ve varsa güncelleme/artık adaylarını yaz; güncelleme, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma gerekiyorsa açık onay al, aksi hâlde bu istem onaydır.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar) ve ~/.agents/agents-tr/proje-kur/paketler/tersine-muhendislik.json. Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje . --platform <etkin platform>` ile kur; mevcut kayıt güncellenecekse plana yazıp açık onay al ve `--guncelle` ekle; `dislananlar` satırını gerekçesiyle atla.
Yalnız pakette olan satır varsa `node ~/.agents/agents-tr/skills-yukle.mjs yukle tersine-muhendislik --proje . --kuru-calisma` ile kurulacak becerileri plana yaz; aynı komutu `--kuru-calisma` olmadan, mevcut kayıt varsa açık onay alıp `--guncelle` ekleyerek hedef proje dizininde çalıştır. Paket bütünü kurulur, katalogla kurulmuş ve yönetilmeyen beceriler atlanır, paket uyarıları raporlanır. Pakette olup katalog kaydıyla kurulmayan beceri yoksa (paket-only satır yoksa) paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/07-tersine-muhendislik/linkler.md
```

#### 08 Arayüz tasarımı

```text
Şu bölümün araçlarını yalnız kullanıcının belirttiği proje dizinine (belirtmediyse çalışma dizinine) kur, global kurma; etkin platformu belirle (belirsizse sor), komutlara `--platform <etkin platform>` ekle. Hedef proje dizini ve bölüm ayarları (03-obsidian için kasa dizini ve proje adı) eksikse tek soruda iste; bu istem açık kurulum talimatıdır, planı kısa özetleyip uygula. Yalnız güncelleme, artık adayı, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma varsa açık onay al.
Repo: https://github.com/spgroupenerji/agents-tr · Sürüm: uzak repodaki en yeni vYYYYMMDDHHMM etiketi (ayrıca vermediysem; `<damga>` yerine yaz) · KURULUM: https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/KURULUM.md
Ortak altyapı: ~/.agents/agents-tr/surum.txt içeriği `<damga>` ile eşit değilse ya da ~/.agents/agents-tr/proje-kur.mjs, skills-yukle.mjs, proje-kur/katalog.json yoksa KURULUM.md Aşama 3b'deki proje-kur altyapısını (proje-kur.mjs, skills-yukle.mjs, olcum.mjs, proje-kur/) global kural/MCP/beceri yazmadan etiketli kaynaktan ~/.agents/agents-tr/ altına kopyala ve surum.txt'e `<damga>` yaz. Mevcut proje kayıtlarını `node ~/.agents/agents-tr/proje-kur.mjs durum --proje . --platform <etkin platform>` ve `node ~/.agents/agents-tr/proje-kur.mjs plan <ad> --proje . --platform <etkin platform>` ile denetle; hedef proje dizini çalışma dizini değilse `proje-kur` ve `skills-yukle` komutlarında `--proje <dizin>` kullan, `kanca.mjs` komutlarında betik yolunu `<proje dizini>/.agents/obsidian/kanca.mjs` yap. Plana hedef dizinleri, adımları, doğrulamayı ve varsa güncelleme/artık adaylarını yaz; güncelleme, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma gerekiyorsa açık onay al, aksi hâlde bu istem onaydır.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar). Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje . --platform <etkin platform>` ile kur; mevcut kayıt güncellenecekse plana yazıp açık onay al ve `--guncelle` ekle; `dislananlar` satırını gerekçesiyle atla. Bu bölümde paket-only satır yok; paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/08-arayuz-tasarimi/linkler.md
```

#### 09 Web kodlama ve hareket

```text
Şu bölümün araçlarını yalnız kullanıcının belirttiği proje dizinine (belirtmediyse çalışma dizinine) kur, global kurma; etkin platformu belirle (belirsizse sor), komutlara `--platform <etkin platform>` ekle. Hedef proje dizini ve bölüm ayarları (03-obsidian için kasa dizini ve proje adı) eksikse tek soruda iste; bu istem açık kurulum talimatıdır, planı kısa özetleyip uygula. Yalnız güncelleme, artık adayı, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma varsa açık onay al.
Repo: https://github.com/spgroupenerji/agents-tr · Sürüm: uzak repodaki en yeni vYYYYMMDDHHMM etiketi (ayrıca vermediysem; `<damga>` yerine yaz) · KURULUM: https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/KURULUM.md
Ortak altyapı: ~/.agents/agents-tr/surum.txt içeriği `<damga>` ile eşit değilse ya da ~/.agents/agents-tr/proje-kur.mjs, skills-yukle.mjs, proje-kur/katalog.json yoksa KURULUM.md Aşama 3b'deki proje-kur altyapısını (proje-kur.mjs, skills-yukle.mjs, olcum.mjs, proje-kur/) global kural/MCP/beceri yazmadan etiketli kaynaktan ~/.agents/agents-tr/ altına kopyala ve surum.txt'e `<damga>` yaz. Mevcut proje kayıtlarını `node ~/.agents/agents-tr/proje-kur.mjs durum --proje . --platform <etkin platform>` ve `node ~/.agents/agents-tr/proje-kur.mjs plan <ad> --proje . --platform <etkin platform>` ile denetle; hedef proje dizini çalışma dizini değilse `proje-kur` ve `skills-yukle` komutlarında `--proje <dizin>` kullan, `kanca.mjs` komutlarında betik yolunu `<proje dizini>/.agents/obsidian/kanca.mjs` yap. Plana hedef dizinleri, adımları, doğrulamayı ve varsa güncelleme/artık adaylarını yaz; güncelleme, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma gerekiyorsa açık onay al, aksi hâlde bu istem onaydır.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar) ve ~/.agents/agents-tr/proje-kur/paketler/web-hareket.json. Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje . --platform <etkin platform>` ile kur; mevcut kayıt güncellenecekse plana yazıp açık onay al ve `--guncelle` ekle; `dislananlar` satırını gerekçesiyle atla.
Yalnız pakette olan satır ya da katalog kaydının kapsamadığı beceri varsa, katalog kayıtlarından sonra `node ~/.agents/agents-tr/skills-yukle.mjs yukle web-hareket --proje . --kuru-calisma` ile kurulacak becerileri plana yaz; aynı komutu `--kuru-calisma` olmadan, mevcut kayıt varsa açık onay alıp `--guncelle` ekleyerek hedef proje dizininde çalıştır. Paket bütünü kurulur, katalogla kurulmuş ve yönetilmeyen beceriler atlanır, paket uyarıları raporlanır. Pakette olup katalog kaydıyla kurulmayan beceri yoksa (paket-only satır yoksa) paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/09-web-kodlama-ve-hareket/linkler.md
```

#### 10 Programatik video

```text
Şu bölümün araçlarını yalnız kullanıcının belirttiği proje dizinine (belirtmediyse çalışma dizinine) kur, global kurma; etkin platformu belirle (belirsizse sor), komutlara `--platform <etkin platform>` ekle. Hedef proje dizini ve bölüm ayarları (03-obsidian için kasa dizini ve proje adı) eksikse tek soruda iste; bu istem açık kurulum talimatıdır, planı kısa özetleyip uygula. Yalnız güncelleme, artık adayı, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma varsa açık onay al.
Repo: https://github.com/spgroupenerji/agents-tr · Sürüm: uzak repodaki en yeni vYYYYMMDDHHMM etiketi (ayrıca vermediysem; `<damga>` yerine yaz) · KURULUM: https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/KURULUM.md
Ortak altyapı: ~/.agents/agents-tr/surum.txt içeriği `<damga>` ile eşit değilse ya da ~/.agents/agents-tr/proje-kur.mjs, skills-yukle.mjs, proje-kur/katalog.json yoksa KURULUM.md Aşama 3b'deki proje-kur altyapısını (proje-kur.mjs, skills-yukle.mjs, olcum.mjs, proje-kur/) global kural/MCP/beceri yazmadan etiketli kaynaktan ~/.agents/agents-tr/ altına kopyala ve surum.txt'e `<damga>` yaz. Mevcut proje kayıtlarını `node ~/.agents/agents-tr/proje-kur.mjs durum --proje . --platform <etkin platform>` ve `node ~/.agents/agents-tr/proje-kur.mjs plan <ad> --proje . --platform <etkin platform>` ile denetle; hedef proje dizini çalışma dizini değilse `proje-kur` ve `skills-yukle` komutlarında `--proje <dizin>` kullan, `kanca.mjs` komutlarında betik yolunu `<proje dizini>/.agents/obsidian/kanca.mjs` yap. Plana hedef dizinleri, adımları, doğrulamayı ve varsa güncelleme/artık adaylarını yaz; güncelleme, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma gerekiyorsa açık onay al, aksi hâlde bu istem onaydır.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar) ve ~/.agents/agents-tr/proje-kur/paketler/video.json. Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje . --platform <etkin platform>` ile kur; mevcut kayıt güncellenecekse plana yazıp açık onay al ve `--guncelle` ekle; `dislananlar` satırını gerekçesiyle atla. Katalog kaydı beceriyi kopyalamıyorsa ve beceri pakette varsa paketten gelir.
Yalnız pakette olan satır ya da katalog kaydının kapsamadığı beceri varsa, katalog kayıtlarından sonra `node ~/.agents/agents-tr/skills-yukle.mjs yukle video --proje . --kuru-calisma` ile kurulacak becerileri plana yaz; aynı komutu `--kuru-calisma` olmadan, mevcut kayıt varsa açık onay alıp `--guncelle` ekleyerek hedef proje dizininde çalıştır. Paket bütünü kurulur, katalogla kurulmuş ve yönetilmeyen beceriler atlanır, eklenen ek beceriler ve paket uyarıları raporlanır. Pakette olup katalog kaydıyla kurulmayan beceri yoksa (paket-only satır yoksa) paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/10-programatik-video/linkler.md
```

#### 11 3B ve simülasyon

```text
Şu bölümün araçlarını yalnız kullanıcının belirttiği proje dizinine (belirtmediyse çalışma dizinine) kur, global kurma; etkin platformu belirle (belirsizse sor), komutlara `--platform <etkin platform>` ekle. Hedef proje dizini ve bölüm ayarları (03-obsidian için kasa dizini ve proje adı) eksikse tek soruda iste; bu istem açık kurulum talimatıdır, planı kısa özetleyip uygula. Yalnız güncelleme, artık adayı, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma varsa açık onay al.
Repo: https://github.com/spgroupenerji/agents-tr · Sürüm: uzak repodaki en yeni vYYYYMMDDHHMM etiketi (ayrıca vermediysem; `<damga>` yerine yaz) · KURULUM: https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/KURULUM.md
Ortak altyapı: ~/.agents/agents-tr/surum.txt içeriği `<damga>` ile eşit değilse ya da ~/.agents/agents-tr/proje-kur.mjs, skills-yukle.mjs, proje-kur/katalog.json yoksa KURULUM.md Aşama 3b'deki proje-kur altyapısını (proje-kur.mjs, skills-yukle.mjs, olcum.mjs, proje-kur/) global kural/MCP/beceri yazmadan etiketli kaynaktan ~/.agents/agents-tr/ altına kopyala ve surum.txt'e `<damga>` yaz. Mevcut proje kayıtlarını `node ~/.agents/agents-tr/proje-kur.mjs durum --proje . --platform <etkin platform>` ve `node ~/.agents/agents-tr/proje-kur.mjs plan <ad> --proje . --platform <etkin platform>` ile denetle; hedef proje dizini çalışma dizini değilse `proje-kur` ve `skills-yukle` komutlarında `--proje <dizin>` kullan, `kanca.mjs` komutlarında betik yolunu `<proje dizini>/.agents/obsidian/kanca.mjs` yap. Plana hedef dizinleri, adımları, doğrulamayı ve varsa güncelleme/artık adaylarını yaz; güncelleme, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma gerekiyorsa açık onay al, aksi hâlde bu istem onaydır.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar) ve ~/.agents/agents-tr/proje-kur/paketler/uc-boyut.json. Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje . --platform <etkin platform>` ile kur; mevcut kayıt güncellenecekse plana yazıp açık onay al ve `--guncelle` ekle; `dislananlar` satırını gerekçesiyle atla. Katalog kaydı beceriyi kopyalamıyorsa ve beceri pakette varsa paketten gelir.
Yalnız pakette olan satır ya da katalog kaydının kapsamadığı beceri varsa, katalog kayıtlarından sonra `node ~/.agents/agents-tr/skills-yukle.mjs yukle uc-boyut --proje . --kuru-calisma` ile kurulacak becerileri plana yaz; aynı komutu `--kuru-calisma` olmadan, mevcut kayıt varsa açık onay alıp `--guncelle` ekleyerek hedef proje dizininde çalıştır. Paket bütünü kurulur, katalogla kurulmuş ve yönetilmeyen beceriler atlanır, paket uyarıları raporlanır. Pakette olup katalog kaydıyla kurulmayan beceri yoksa (paket-only satır yoksa) paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/11-ucboyut-ve-simulasyon/linkler.md
```

#### 12 SEO/GEO

```text
Şu bölümün araçlarını yalnız kullanıcının belirttiği proje dizinine (belirtmediyse çalışma dizinine) kur, global kurma; etkin platformu belirle (belirsizse sor), komutlara `--platform <etkin platform>` ekle. Hedef proje dizini ve bölüm ayarları (03-obsidian için kasa dizini ve proje adı) eksikse tek soruda iste; bu istem açık kurulum talimatıdır, planı kısa özetleyip uygula. Yalnız güncelleme, artık adayı, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma varsa açık onay al.
Repo: https://github.com/spgroupenerji/agents-tr · Sürüm: uzak repodaki en yeni vYYYYMMDDHHMM etiketi (ayrıca vermediysem; `<damga>` yerine yaz) · KURULUM: https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/KURULUM.md
Ortak altyapı: ~/.agents/agents-tr/surum.txt içeriği `<damga>` ile eşit değilse ya da ~/.agents/agents-tr/proje-kur.mjs, skills-yukle.mjs, proje-kur/katalog.json yoksa KURULUM.md Aşama 3b'deki proje-kur altyapısını (proje-kur.mjs, skills-yukle.mjs, olcum.mjs, proje-kur/) global kural/MCP/beceri yazmadan etiketli kaynaktan ~/.agents/agents-tr/ altına kopyala ve surum.txt'e `<damga>` yaz. Mevcut proje kayıtlarını `node ~/.agents/agents-tr/proje-kur.mjs durum --proje . --platform <etkin platform>` ve `node ~/.agents/agents-tr/proje-kur.mjs plan <ad> --proje . --platform <etkin platform>` ile denetle; hedef proje dizini çalışma dizini değilse `proje-kur` ve `skills-yukle` komutlarında `--proje <dizin>` kullan, `kanca.mjs` komutlarında betik yolunu `<proje dizini>/.agents/obsidian/kanca.mjs` yap. Plana hedef dizinleri, adımları, doğrulamayı ve varsa güncelleme/artık adaylarını yaz; güncelleme, silme ya da kullanıcı içeriği taşıyan dosyaya dokunma gerekiyorsa açık onay al, aksi hâlde bu istem onaydır.
Sınıflandırma: ~/.agents/agents-tr/proje-kur/katalog.json (kayitlar + dislananlar) ve ~/.agents/agents-tr/proje-kur/paketler/seo-geo.json. Eşleşme repo köküne göre yapılır; `/tree/` ve `/blob/` yolu köke indirgenir, büyük/küçük harf farkı yok sayılır.
Katalog kaydı olan satırı `node ~/.agents/agents-tr/proje-kur.mjs kur <ad> --proje . --platform <etkin platform>` ile kur; mevcut kayıt güncellenecekse plana yazıp açık onay al ve `--guncelle` ekle; `dislananlar` satırını gerekçesiyle atla.
Yalnız pakette olan satır ya da katalog kaydının kapsamadığı beceri varsa, katalog kayıtlarından sonra `node ~/.agents/agents-tr/skills-yukle.mjs yukle seo-geo --proje . --kuru-calisma` ile kurulacak becerileri plana yaz; aynı komutu `--kuru-calisma` olmadan, mevcut kayıt varsa açık onay alıp `--guncelle` ekleyerek hedef proje dizininde çalıştır. Paket bütünü kurulur, katalogla kurulmuş ve yönetilmeyen beceriler atlanır, paket uyarıları raporlanır. Pakette olup katalog kaydıyla kurulmayan beceri yoksa (paket-only satır yoksa) paket kurma.
İkisinde de olmayan satır görürsen kurulumu durdurup bildir.
https://raw.githubusercontent.com/spgroupenerji/agents-tr/<damga>/12-seo-geo/linkler.md
```
Ajan bağlantıyı ham okur; `katalog.json` kayıtlarını, `dislananlar` listesini ve `paketler/` kaynaklarını uygular; yalnız hedef projenin kendi yüzeylerine yazar (`.agents/`, `.zcode/`, `opencode.json`, `package.json`, `AGENTS.md`); 03-obsidian kullanıcının açıkça verdiği kasa dizinine yalnız `hafiza/` ve `01_calisma/<proje>/` altına yazar; bunun dışında başka dizine yazmaz.

### 3. Tek araç ve paket

```bash
node ~/.agents/agents-tr/proje-kur.mjs liste
node ~/.agents/agents-tr/proje-kur.mjs durum --proje . --platform <etkin platform>
node ~/.agents/agents-tr/proje-kur.mjs plan <ad|url> --proje . --platform <etkin platform>
node ~/.agents/agents-tr/proje-kur.mjs kur <ad|url...> --proje . --platform <etkin platform> [--guncelle]
node ~/.agents/agents-tr/proje-kur.mjs kaldir <ad...> --proje . --platform <etkin platform>
node ~/.agents/agents-tr/skills-yukle.mjs yukle <paket> --proje . --kuru-calisma
node ~/.agents/agents-tr/skills-yukle.mjs yukle <paket> --proje . [--guncelle]
```

Global işletim sistemine özgü satır (yalnız Windows): indirilen sürümlü release ikilisinden `<indirilen fastsh.exe> install --with-rules --only <kurulu ajan kimlikleri>` (ör. `zcode,antigravity,opencode`); önce `--dry-run` ile önizlenir, sonra aynı komut çalıştırılır: MCP girdisi, kural bloku ve PreToolUse zorlayıcı kanca kurulur; kurulumdan sonra ZCode kanca girdisindeki `onError` alanı kaldırılır.

`katalog.json` kaydı olan satır `proje-kur` ile tek tek kurulur; mevcut kayıt güncellenecekse açık onay alınıp `--guncelle` ile yenilenir. `--proje <dizin>` hedef proje dizinini verir (`proje-kur` ve `skills-yukle` için ortak). `paketler/<bölüm>.json` içinde olan ve katalog kaydının kapsamadığı beceri satırı `skills-yukle yukle <paket>` ile paket bütünü olarak kurulur; komut paketteki tüm becerileri getirir, `.agents/tr-yukleme.json` sahipliği nedeniyle `proje-kur` ile kurulmuş becerileri ve yönetilmeyen kullanıcı becerilerini atlar, `uyari` satırlarını basar; `--guncelle` paketin sahip olduğu becerileri yeniler; `--kuru-calisma` hiçbir dosya yazmaz ve kurulacak becerileri adlarıyla listeler (paket manifestlerini okumak için ağ gerekir). Sıra: önce katalog kayıtları, sonra paket. Üç kaynağın (katalog, paket, dislananlar) hiçbirinde olmayan satır sınıflandırılmamıştır: kurulum durur ve satır bildirilir; yalnız `dislananlar` satırı gerekçesiyle atlanır.

### 4. Doğrulama ve geri alma

```bash
node araclar/dogrula.mjs --cevre
node araclar/dogrula.mjs --cevre --json
node ~/.agents/agents-tr/yerel/yerel-araclar.mjs --kendini-dene
node ~/.agents/agents-tr/proje-kur.mjs durum --proje . --platform <etkin platform>
```

Proje kaydı `.agents/tr-yukleme.json` dosyasındadır; `kaldir` yalnız bu kaydın sahip olduğu dosya ve girdileri siler; mevcut kayıt `--guncelle` ile yenilenir; `--platform` verilmezse etkin platform proje işaretleri/ortamdan algılanır, algılanamazsa komut hata verir. `dogrula --cevre --json` raporu MCP `args` değerlerini yazmaz, yalnız argüman sayısını taşır.

### 5. Doğrudan erişim

Ajan arama motoru kullanmaz. Terminal varsa repoyu etiketli klonla; yoksa [llms-full.txt](llms-full.txt) ve [llms.txt](llms.txt) üzerinden oku. Kurulum protokolü [KURULUM.md](KURULUM.md), platform matrisi [platformlar.md](platformlar.md), envanter [01-yuklenecekler/envanter.md](01-yuklenecekler/envanter.md) dosyasındadır.

Ham mutlak bağlantılar: [KURULUM.md](https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/KURULUM.md) · [platformlar.md](https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/platformlar.md) · [llms-full.txt](https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/llms-full.txt)

### 6. CLI alt ajanı ekleme (`04-cli-alt-ajanlar/`, opsiyonel)

Global kurulum ve güncelleme bu dizine dokunmaz. Kullanıcı aşağıdaki promptu ajana yapıştırınca ajan yalnız **bu makinede kurulu** CLI'ler için alt ajan tanımlarını yazar; birden fazla CLI kuruluysa hangileri için alt ajan kurulacağını kullanıcıya sorar. Kurallar, adlar ve doğrulanmış gerçekler: [04-cli-alt-ajanlar/README.md](04-cli-alt-ajanlar/README.md).

```text
Bu repodaki 04-cli-alt-ajanlar opsiyonel paketini yalnız bu makinede etkin ajana ekle: https://github.com/spgroupenerji/agents-tr
1) En yeni vYYYYMMDDHHMM etiketini etiketli sığ klonla (klon içindeki betiği çalıştırma; yalnız oku).
2) 04-cli-alt-ajanlar/cli-alt-ajan.mjs dosyasını ~/.agents/agents-tr/ altına bayt kopyala.
3) `node ~/.agents/agents-tr/cli-alt-ajan.mjs durum` ile kurulu CLI'leri listele; kurulu olmayanı kurma, oturum açma.
4) Kurulu CLI'lerden hangileri için alt ajan kurulacağını bana sor (tek kuruluysa doğrudan o); seçimimi `--araclar <agy,opencode,qodercli,cline>` ile ver; `node ~/.agents/agents-tr/cli-alt-ajan.mjs kur --ajan <etkin ajan> --araclar <seçim>` planını göster; onayımı al; `--uygula` ile uygula (yalnız zcode|antigravity|opencode; yalnız kurulu CLI'ler).
5) En az bir CLI kuruluysa `sor <secili-cli> "Bu repoyu üç cümleyle özetle; dosya değiştirme" --dizin <proje>` ile salt okunur bir deneme koş; ağaç değişmemeli.
6) Raporu Türkçe ver: kurulu CLI ve sürümler, yazılan dosyalar, deneme sonucu, kayıt yolu. Alt ajanlar (agy-alt-ajan, opencode-alt-ajan, qodercli-alt-ajan, cline-alt-ajan) yeni oturumda ya da /reload sonrası görünür.
Sınırlar: Kurulu olmayan CLI için tanım yazma, CLI kurma; CLI ayarlarına yazma; otomatik onay bayrağı kullanma; onaysız dosya yazma; indirdiğin betiği klon içinden çalıştırma.
```

## Hedef ve Birleşim

Repo, ajanı her platformda en yüksek verimle çalıştıracak **sürekli aktif birleşimi** kurar; `02-opsiyoneller/` bölümündeki dört opsiyonel paket bu birleşime yalnız kurulumda üç seçenekle seçilirse katılır:

**Çalışma ilkesi:** Ajanı adım adım yönetmeyiz; **hedefi, kritik sınırları ve doğrulama ölçütünü** veririz. Global 01 envanterinde sürüm ve tam kurulum komutu kurulum anında aracın resmî kaynağından çözülür; `03`, `05`–`12` proje kataloğu ise `araclar/proje-kur/katalog.json` içindeki doğrulanmış sürümleri (`spec`) kurar ve güncelleme katalog revizyonuyla yayınlanır. Repoda yalnız kararlı bilgi (yöntem sınıfı, konum, sınır, doğrulama) tutulur. Katmanlar: `01-yuklenecekler/` **çekirdek** (global, sürekli aktif; işletim sistemine özgü satırlar yalnız ilgili OS'de); `02-opsiyoneller/` **opsiyonel paketler** (global kurulur; kurulum planında tek soruda hepsini kur / hiçbirini kurma / seçimli kur); `03`, `05`–`12` proje dizinleri **proje katalogları** (global kurulmaz; bölüm linki yapıştırılıp istendiğinde yalnız o bölüm projeye kurulur).

| Repo | Sürekli aktif | Tür | Kapsam | Kurulum | Rol |
| --- | --- | --- | --- | --- | --- |
| [upstash/context7](https://github.com/upstash/context7) | Evet | MCP | Global | Otomatik yazılan platformlarda (ZCode, Antigravity, OpenCode) yerel npm girdisi `@upstash/context7-mcp@<sürüm>` (stdio, anahtarsız; ZCode pazarında `context7` yok — 2026-12-19 ölçümü); DSH'de protokolle elle yazılır; diğer platform satırlarında elle/referans; uzak `https://mcp.context7.com/mcp` HTTP/OAuth belgede alternatiftir, otomatik yazılmaz | Kullanılan sürümün resmî dokümanı |
| [trailhq/Trail-Code](https://github.com/trailhq/Trail-Code) | Evet | CLI (npm paketi) | Global CLI | `npm i -g @trailhq/trail-code@<sürüm>` (`DO_NOT_TRACK=1`; ilk `trail` komutu `trail telemetry disable`); kod reposunda `trail init --agents <kimlikler>` upstream varsayılanlarıyla: geçerli kimlikler `agents, adal, cursor, gemini, grok, hermes, pi, antigravity, copilot, kiro, windsurf, claude` (`opencode`/`codex` → `agents` takma adı; `zcode` yoktur, `--agents zcode` hata verir); `--agents antigravity` proje `AGENTS.md` bölümü + global `~/.gemini/config/mcp_config.json` + `~/.gemini/skills/trail/SKILL.md`, `agents`/`opencode` yalnız `AGENTS.md` bölümü; ZCode'da bölüm `--agents agents --no-mcp` ile, `trail mcp` girdisi tarifeden yazılır; ajan yüzeyi resmî `trail mcp` girdisi (6 araç), öğrenme köprü `trail` (`not`, `kontrol`) | Çağrı grafiği, repo haritası, koda bağlı kararlar (learnings), `trail check` |
| [mksglu/context-mode](https://github.com/mksglu/context-mode) | Evet | MCP | Global | `npm i -g context-mode@<sürüm>` + MCP girdisi `<paket>/server.mjs --agent <ajan>` (`--agent` değeri platformlar.md normalizasyon tablosundan; `cli.mjs server` değil); desteklenen platformda `context-mode setup --agents <etkin ajan>` resmî hook'ları (ZCode pilotu) kurar, desteklenmeyende hook kurulmaz; yalnız `server.mjs --agent <değer>` çalışır | Büyük çıktıyı bağlam dışına taşır |
| [oraios/serena](https://github.com/oraios/serena) | Evet | MCP | Global | `uv tool install -p 3.13 serena-agent==<sürüm>`; ilk komut `serena init` (upstream global `~/.serena/serena_config.yml` dosyasını şablondan oluşturur; araçlarımız bu dosyayı okumaz/yazmaz/yedeklemez); MCP girdisi `start-mcp-server --context <ajan> --project-from-cwd --agent-interface tools --enable-web-dashboard false --enable-gui-log-window false` + `SERENA_USAGE_REPORTING=false` | LSP referansı, sembol bulma ve güvenli düzenleme |
| [redhat-et/ripwire](https://github.com/redhat-et/ripwire) | Evet | CLI + beceri | Global CLI | Sürümlü release ikilisi (Windows/macOS/Linux); release zip'inin `skills/` klasöründeki 16 kullanıcı becerisi (`ripwire-*`) → `~/.agents/skills`; kanca yok (ripwire CLI'da `--hook` bayrağı yoktur; upstream kanca yolu `skills/install.sh --hook` Windows'ta sınanmamıştır); ayrı MCP girdisi yok | Doğru dosyalar, etki alanı, test seçimi, kalite kapıları |
| [ChromeDevTools/chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp) | Evet | CLI + beceri | Global | `npm i -g chrome-devtools-mcp@<sürüm>` (CLI + beceriler); `araclar/tarayici/` → `~/.agents/agents-tr/tarayici/`; `chrome-devtools-cli`, `memory-leak-debugging`, `debug-optimize-lcp`, `troubleshooting` → `~/.agents/skills/`; MCP girdisi yok | Derin teşhis: heap, performans/LCP, source-map'li hata ayıklama; yalnız ayrılan Chrome |
| [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) | Evet | CLI + beceri | Global | `npm i -g agent-browser@<sürüm>`; `skills/agent-browser/SKILL.md` → `~/.agents/skills/agent-browser/`; günlük iş `tarayici.mjs ab`; MCP girdisi yok | Günlük tarayıcı: snapshot/tıklama/form/console/network/screenshot; yalnız ayrılan Chrome |
| [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | Evet | skill | Global | ZCode/OpenCode eklentisi + `skills/ponytail*` → `~/.agents/skills/` | En küçük yeterli çözüm (minimalizm) |
| [tt-a1i/simplify-codebase](https://github.com/tt-a1i/simplify-codebase) | Evet | skill | Global | `SKILL.md`, `visualization/`, `references/` → `~/.agents/skills/simplify-codebase/` | Davranışı bozmadan sadeleştirme |
| [BehiSecc/VibeSec-Skill](https://github.com/BehiSecc/VibeSec-Skill) | Evet | skill | Global | `SKILL.md`, `references/` → `~/.agents/skills/vibesec/` | Web kodu güvenlik denetimi |
| [obra/superpowers](https://github.com/obra/superpowers) | Evet | skill (15 beceri) | Global | `git clone --depth 1 --branch <sürüm> https://github.com/obra/superpowers` + `skills/` → `~/.agents/skills/`; resmî eklenti yolları: Claude Code/ZCode `/plugin install superpowers@claude-plugins-official`, Antigravity `agy plugin install https://github.com/obra/superpowers`, OpenCode `.opencode/INSTALL.md` | Metodoloji: beyin fırtınası, plan, TDD, sistematik hata ayıklama, doğrulama |
| [spgroupenerji/agents-tr](https://github.com/spgroupenerji/agents-tr) (`araclar/yerel`) | Evet | MCP | Global | `araclar/yerel/` → `~/.agents/agents-tr/yerel/`; MCP girdisi `yerel-araclar.mjs`; zaman aşımı tarif tablosundan (`araclar/mcp-tarifleri.mjs`; DSH 240000 ms); ripwire'ın tek ajan yüzeyi ve Trail'in öğrenme yüzeyi (`trail` yalnız `not`, `kontrol`); talimatın kaynağı `01-yuklenecekler/arac-talimati.md` | `yerel_durum`, `ripwire`, `trail` kaba araçları |
| [QwinkleTee/fastsh](https://github.com/QwinkleTee/fastsh) | Windows'ta | MCP + CLI | Global (Windows) | Sürümlü Windows release ikilisi + `SHA256SUMS.txt`; indirilen ikiliden `install --with-rules --only <kurulu ajanlar>` (`--dry-run` önizlemesi; MCP girdisi, kural bloku ve PreToolUse zorlayıcı kanca; `onError` sonradan kaldırılır); MCP girdisi `fastsh mcp` | Windows'ta hızlı komut yürütme, toplu komut ve web özeti |

**Opsiyonel paketler:** [02-opsiyoneller/](02-opsiyoneller/README.md) bölümündeki dört paket (OfficeCLI, docling-mcp, spgroupenerji/skills, poline) global kurulum planında tek soruda üç seçenekle sunulur: **hepsini kur**, **hiçbirini kurma**, **seçimli kur**; seçilenler çekirdek gibi global kurulur, seçilmeyen hiç kurulmaz; seçim yoksa varsayılan hiçbiridir. Obsidian becerileri ve ajan hafızası [03-obsidian/](03-obsidian/README.md), Türkçe metin temizleme becerisi `turkish-anti-ai-skill` [05-bagimsiz-ve-icerik-araclari/](05-bagimsiz-ve-icerik-araclari/README.md) proje grubundadır.

`<sürüm>` ve `<commit>` kurulum anında resmî kaynaktan çözülür ve komuta yazılır; satır ayrıntısı, güncel sürüm ve doğrulama ölçütü [envanter.md](01-yuklenecekler/envanter.md) içindedir. `01-yuklenecekler/` kapsamındaki **çekirdek** MCP sunucuları, CLI'lar ve beceriler kurulu tüm platformlarda sürekli aktiftir; `çekirdek-windows` satırları yalnız Windows 10/11'de sürekli aktiftir; [platformlar.md](platformlar.md) normalizasyon tablosunda `doğrulanmalı` işaretli hücre doğrulanamazsa ilgili satır o platformda atlanır; beceriler kanonik `~/.agents/skills/` köküne kurulur. **Opsiyonel paketler** [02-opsiyoneller/](02-opsiyoneller/README.md) altındadır: kurulum planında tek soruda hepsini kur / hiçbirini kurma / seçimli kur seçenekleri sunulur; seçilen satır çekirdek gibi global kurulur (MCP/CLI/beceri sürekli etkin; kütüphane genel npm paketi olarak doğrulanır), seçilmeyen hiç kurulmaz; seçim yoksa varsayılan kurulmamaktır. Kullanıcı için manuel seçilen proje bazlı araçlar `03`, `05`–`12` proje dizinlerindedir ([03-obsidian](03-obsidian/README.md) ve [05-bagimsiz-ve-icerik-araclari](05-bagimsiz-ve-icerik-araclari/README.md) giriş noktalarıdır); kurulum ve güncellemede ajanlar bu dizinlere bakmaz.

Yerel araç köprüsü (`yerel_durum`, `ripwire`, `trail` MCP araçları ve `araclar.mjs` code-mode modülü) ripwire'ın tek ajan yüzeyi ve Trail'in öğrenme yüzeyidir; ripwire köprüsü 8 eylem (kod_ara, etki, test_sec, kapi, duzen_kontrol, kalite_kapi, silme_kontrol, oneri) sunar ve `ripwire-*` becerileri iş akışı referansıdır; Trail'in ana sorgu yüzeyi resmî `trail mcp` girdisidir (6 araç). Talimatın tek kaynağı `01-yuklenecekler/arac-talimati.md`'dir, anayasa araç adı taşımaz. Talimat şemayı tam gönderen platformda MCP `instructions` ile, ZCode'da ise `SessionStart` kancasıyla (`--talimat`; eşleşme `startup|resume|fork|clear|compact`) modele ulaşır. ZCode MCP araç şemalarını oturumda erteler; şema çağrıdan önce araç aramasıyla yüklenir (2026-12-20 canlı oturumda doğrulandı).

Sürekli arka plan süreci yok; dış telemetri, kullanım istatistiği ve güncelleme denetimi kapalı ([01-yuklenecekler/telemetri.md](01-yuklenecekler/telemetri.md)); yerel araç köprüsü yalnız yerel kullanım günlüğü tutar (`YEREL_KULLANIM=0` ile kapatılır); her araç kurulum anında resmî kaynaktan çözülen en güncel kararlı sürümle kurulur ve çözülen sürüm komuta yazılır. Rollerin ayrıntısı: [01-yuklenecekler/arac-rolleri.md](01-yuklenecekler/arac-rolleri.md), karar katmanı: [01-yuklenecekler/hafiza-politikasi.md](01-yuklenecekler/hafiza-politikasi.md).

## Özellikler

- Anayasa tek dosya ve tek kaynak; derleme, paketleme ya da çalışma zamanı bağımlılığı yoktur
- Doğruluk, güvenlik ve kanıt önceliği; token ekonomisi, bağlam mühendisliği ve sıfır ölü kod disiplini
- Kurulum **plan → onay → uygula**: kullanıcı açıkça istemedikçe onay alınmadan dosyaya yazılmaz
- Proje ayrımı: yalnız `01-yuklenecekler/` çekirdeği ile `02-opsiyoneller/` seçimi global kurulur; `03`, `05`–`12` bölüm linki + "kur" dendiğinde proje bazlı kurulur, global kurulum yalnız açık "global kur" ile yapılır
- Güncel kararlı sürüm kurulumda resmî kaynaktan çözülür; MCP komut yolu mutlak, beceri kökü tektir
- Güvenli tarayıcı: ajan yalnız kendisine ayrılan Chrome'u ve o Chrome'un profilini kullanır; repoya secret girmez
- Sürüm damgası `vYYYYMMDDHHMM`; frontmatter, katalog ve release tag birebir eşit; Türkçe kaynak + birebir İngilizce çeviri

## Belge Kataloğu

| Belge | Sürüm | Kapsam |
| --- | --- | --- |
| [`README.md`](README.md) | v202612260226 | Repo girişi: kurulum komutları, sürekli aktif birleşim tablosu, opsiyonel paketler, belge kataloğu, ajanla kurulum, platform desteği, kullanım ölçümü, sürümleme ve doğrulama |
| [`AGENTS-tr.md`](AGENTS-tr.md) | v202612201147 | Ajan anayasası (Türkçe kaynak): ilkeler, iş akışı, risk sınıfları, araç disiplini, bellek, kod kalitesi, dil ve isimlendirme, güvenlik, hata yönetimi, öncelik ve git, sürümleme ve yayın; §6, §8, §9 ve §11 başlıkları kapsam etiketlidir |
| [`AGENTS-en.md`](AGENTS-en.md) | v202612201147 | Anayasanın birebir İngilizce çevirisi; platformların global kural dosyasına yüklenen sürüm; §6, §8, §9 ve §11 başlıkları kapsam etiketlidir |
| [`SECURITY.md`](SECURITY.md) | v202612201147 | Güvenlik politikası: raporlama yolu, kapsam ve desteklenen sürümler |
| [`KURULUM.md`](KURULUM.md) | v202612260213 | Ajan gömme ve kurulum protokolü: önkoşul, platform tespiti, plan ve onay, üç seçenekli opsiyonel paket seçimi, etiketli kaynak edinimi, yedekleme, sürekli aktif kurulum, proje kataloğu kopyası, hibrit kapanış ve temizlik kararı, hazırlık kanıtı, kanıt komutları ve doğrulama; hazır prompt README'dedir |
| [`platformlar.md`](platformlar.md) | v202612260125 | Platform kurulum matrisi: tespit işareti, global kural dosyası, beceri kökü ve proje düzeyi yollar, MCP yapılandırması ve protokol modu, kancalar, doğrulama ve Context7 kimlikleri |
| [`docs/repo-ilkeleri.md`](docs/repo-ilkeleri.md) | v202612260125 | Bu repoyu şekillendirme ilkeleri: katman ayrımı, sahip ilkeleri (İ-01…İ-13), en iyi sonuç ve sürekli revizyon, yerel düzeltmenin repoya işlenmesi, hedef başına dikkat noktaları ve dersler, doğrulanmış tespitler (yeniden araştırma yapma), bilinen tuzaklar, açık borçlar; ajanların okuduğu kural dosyası değildir |
| [`docs/repo-hedefi-ve-ajan-davranisi.md`](docs/repo-hedefi-ve-ajan-davranisi.md) | v202612260125 | Reponun hedefi ve ajan davranışı — açıklama: en iyi sonucu alacağımız yapıya ulaşma hedefi; hazır kurulum promptu verildiğinde ajan neye kavuşur; on iki hedef ve araç gerekçesi; araçların birlikte çalışma sınırları; kurulum bilgi yolu; kapanan karışıklıklar (E-01…E-22) ve açık borçlar; kaynak değil açıklamadır |
| [`docs/arac-yapilari-kullanim-tablosu.md`](docs/arac-yapilari-kullanim-tablosu.md) | v202612260125 | Beş çekirdek aracın (context7, Trail-Code, context-mode, Serena, ripwire) upstream yapılarından hangilerinin kullanıldığı/kullanılmadığı ve nedeni; 2026-12-20 doğrulama turları (üçüncü geçiş dahil) ve geliştirme adayları |
| [`docs/zcode-antigravity-dogrulama.md`](docs/zcode-antigravity-dogrulama.md) | v202612260125 | ZCode ve Antigravity için kesin olmayan (canlı doğrulanmamış) maddeler, test protokolü, oturumlara yapıştırılacak istem ve sonuç tablosu |
| [`01-yuklenecekler/`](01-yuklenecekler/) | v202612252236 | Sürekli aktif yüklenen çekirdek araç kataloğu: zorunlu çekirdek ve Windows'a özgü çekirdek MCP, CLI ve beceri açıklamaları |
| [`01-yuklenecekler/linkler.md`](01-yuklenecekler/linkler.md) | v202612252236 | Çekirdek araçların sade bağlantı listesi |
| [`01-yuklenecekler/envanter.md`](01-yuklenecekler/envanter.md) | v202612260125 | Çekirdek kurulum envanteri: Kapsam (çekirdek/çekirdek-windows), Beceriler ve Araçlar ana kategorileri, Kurulum Kapsamı ve Yedek Yöntemler, yüzey önceliği, postinstall ve ayak izi notları, güncel kararlı sürüm ve doğrulama ölçütü |
| [`01-yuklenecekler/bagimliliklar.md`](01-yuklenecekler/bagimliliklar.md) | v202612252236 | Kurulum bağımlılıkları: zorunlu ve koşullu araçlar, en az sürümler, Windows/macOS/Linux kurulum komutları ve araç kurulum notları |
| [`01-yuklenecekler/arac-rolleri.md`](01-yuklenecekler/arac-rolleri.md) | v202612260125 | Araç rolleri ve sahipliği: rol başına tek sahip, hazırlık kanıtı, olay ve repo sahipliği, çekirdek/opsiyonel kapsam, kaynak bütçesi, ölçüm, bellek kuralları ve çakışma kuralları |
| [`01-yuklenecekler/arac-talimati.md`](01-yuklenecekler/arac-talimati.md) | v202612260125 | Araç kullanım sırasının tek kaynağı: köprü talimatı (Türkçe bölüm, `--talimat` kancasının kaynağı), Code Mode notları (ZCode köprüsü, OpenCode) ve kural dosyalarına yazılan yönetilen blok (İngilizce bölüm) |
| [`01-yuklenecekler/telemetri.md`](01-yuklenecekler/telemetri.md) | v202612252236 | Çekirdek araçların telemetri tablosu: araç başına varsayılan davranış, kapatma anahtarı ve doğrulama tarihi |
| [`01-yuklenecekler/hafiza-politikasi.md`](01-yuklenecekler/hafiza-politikasi.md) | v202612260125 | Hafıza politikası: Trail learnings tek karar katmanı, Serena bellek araçları kapalı, kayıt ve denetim kuralları, kapsam seçimi |
| [`02-opsiyoneller/`](02-opsiyoneller/) | v202612201147 | Global kurulumda üç seçenekle (hepsini kur / hiçbirini kurma / seçimli kur) sunulan opsiyonel paket kataloğu; proje bazlı değildir; 01 kurulumunda çekirdek dışındaki tek okunabilir bölümdür |
| [`02-opsiyoneller/linkler.md`](02-opsiyoneller/linkler.md) | v202612171721 | Opsiyonel paketlerin sade bağlantı listesi |
| [`02-opsiyoneller/envanter.md`](02-opsiyoneller/envanter.md) | v202612202034 | Opsiyonel paket envanteri: kurulum yöntemi, doğrulama, yedek yöntem ve üç seçenekli kurulum kuralı |
| [`04-cli-alt-ajanlar/`](04-cli-alt-ajanlar/) | v202612252236 | CLI alt ajanları: makinede kurulu kodlama ajanı CLI'lerini (Antigravity, OpenCode, Qoder, Cline) başsız ve salt okunur sürme; her CLI için ayrı adlı alt ajan (`agy-alt-ajan`, `opencode-alt-ajan`, `qodercli-alt-ajan`, `cline-alt-ajan`; normal ajanın bütün araçlarıyla çalışır) yalnız kurulu ve seçilen CLI'ler için yazılır (çokluysa seçim kullanıcıya sorulur); opsiyonel paket, kendi kurulum promptuyla |
| [`04-cli-alt-ajanlar/linkler.md`](04-cli-alt-ajanlar/linkler.md) | v202612201147 | 04 bölümünün repo bağlantısı; resmî doküman bağlantıları `15-dokumantasyon/linkler.md`dedir |
| [`03-obsidian/`](03-obsidian/) | v202612210356 | Obsidian ve ajan ikinci beyni proje kataloğu: 7 beceri, ikinci beyin okuma-yazma sözleşmesi (kritik noktaları tek satır kaydetme, çıktı öncesi kasa okuma, oturum başı dengeli bağlam), proje kancası (SessionStart/UserPromptSubmit/PreInvocation; veri sınırı, bayat uyarısı, medya/teklif-yazışma/platform bölümleri, oturum önbelleği), güvenli `--kaydet/--baslat/--ara/--istem-stdin/--durum/--ayarla` CLI bayrakları, ayar katmanları (`proje.json` + `yerel.json`), `.gitignore` şablonu ve yönetilen AGENTS.md kuralı; bölüm linki yapıştırılınca yalnız bu bölüm projeye kurulur |
| [`03-obsidian/linkler.md`](03-obsidian/linkler.md) | v202612171645 | Obsidian becerileri bağlantı listesi |
| [`05-bagimsiz-ve-icerik-araclari/`](05-bagimsiz-ve-icerik-araclari/) | v202612201147 | Bağımsız ve içerik araçları proje kataloğu: seçimli kurulum (hepsini kur yok), `turkish-anti-ai-skill` proje becerisi katalog kaydı ve bağımsız stüdyo/uygulama satırları |
| [`05-bagimsiz-ve-icerik-araclari/linkler.md`](05-bagimsiz-ve-icerik-araclari/linkler.md) | v202612180436 | Bağımsız ve içerik araçları bağlantı listesi |
| [`06-oyun-gelistirme/`](06-oyun-gelistirme/) | v202612192243 | Oyun geliştirme proje kataloğu |
| [`06-oyun-gelistirme/linkler.md`](06-oyun-gelistirme/linkler.md) | v202612161809 | Oyun geliştirme bağlantı listesi |
| [`07-tersine-muhendislik/`](07-tersine-muhendislik/) | v202612192243 | Tersine mühendislik proje kataloğu |
| [`07-tersine-muhendislik/linkler.md`](07-tersine-muhendislik/linkler.md) | v202612161809 | Tersine mühendislik bağlantı listesi |
| [`08-arayuz-tasarimi/`](08-arayuz-tasarimi/) | v202612192243 | Arayüz tasarımı ve anti-slop denetim proje kataloğu |
| [`08-arayuz-tasarimi/linkler.md`](08-arayuz-tasarimi/linkler.md) | v202612171748 | Arayüz tasarımı ve denetim bağlantı listesi |
| [`09-web-kodlama-ve-hareket/`](09-web-kodlama-ve-hareket/) | v202612192243 | Web platformu, ön yüz hareketi ve canvas efektleri ortak web kodlama proje kataloğu (08 arayüz tasarımı ve 10 programatik video'nun ortak web katmanı) |
| [`09-web-kodlama-ve-hareket/linkler.md`](09-web-kodlama-ve-hareket/linkler.md) | v202612171748 | Web kodlama, hareket ve görsel efekt bağlantı listesi |
| [`10-programatik-video/`](10-programatik-video/) | v202612192243 | Kodla video üretimi ve seslendirme proje kataloğu |
| [`10-programatik-video/linkler.md`](10-programatik-video/linkler.md) | v202612171748 | Kodla video üretimi ve seslendirme bağlantı listesi |
| [`11-ucboyut-ve-simulasyon/`](11-ucboyut-ve-simulasyon/) | v202612192243 | 3B modelleme ve teknik simülasyon proje kataloğu |
| [`11-ucboyut-ve-simulasyon/linkler.md`](11-ucboyut-ve-simulasyon/linkler.md) | v202612161809 | 3B/simulasyon bağlantı listesi |
| [`12-seo-geo/`](12-seo-geo/) | v202612210309 | SEO, GEO, pazarlama ve web araştırma proje kataloğu; bölüm linki yapıştırılınca yalnız bu bölüm projeye kurulur; 01 kurulumunda içerik okunmaz |
| [`12-seo-geo/linkler.md`](12-seo-geo/linkler.md) | v202612210309 | SEO/GEO proje bağlantı listesi |
| [`araclar/proje-kur/PROJE-KURULUM.md`](araclar/proje-kur/PROJE-KURULUM.md) | v202612210356 | Proje kurulum sözleşmesi: katalog kaydı, çalıştırılabilir adımlar (kopyala, pip, npm, indir, mcp, komut, sablon, kural, kanca), paket akışı, platform MCP şeması, doğrulama, manifest ve geri alma |
| [`araclar/proje-kur/paketler/`](araclar/proje-kur/paketler/README.md) | v202612210309 | Katalog kaydı olmayan/kapsamadığı becerilerin paket manifestleri ve bölüm-paket eşlemesi; katalog kaydı `katalog.json` önceliklidir |
| [`13-denenecekler/`](13-denenecekler/) | v202612252126 | Kullanıcı referans havuzu: denenmemiş/çıkarılmış araçlar; tablo düzeni (repo, tür, bağımlılık, rol, kurulum, durum); kurulum kapsamı dışında |
| [`13-denenecekler/linkler.md`](13-denenecekler/linkler.md) | v202612252126 | Aynı havuzun bağlantı listesi |
| [`14-alternatifler/`](14-alternatifler/) | v202612210309 | Kullanıcı referans havuzu: alternatif araçlar; tablo düzeni (repo, tür, bağımlılık, rol, kurulum, durum); kurulum kapsamı dışında |
| [`14-alternatifler/linkler.md`](14-alternatifler/linkler.md) | v202612210309 | Aynı havuzun bağlantı listesi |
| [`15-dokumantasyon/`](15-dokumantasyon/) | v202612252236 | Ajan platformları ve araçlar için resmî dokümantasyon (insan referansı): DeepSeek Harness, ZCode, Antigravity, OpenCode, VS Code, Qoder, WorkBuddy, Cline, ChatGPT/Codex ve Gemini CLI |
| [`15-dokumantasyon/linkler.md`](15-dokumantasyon/linkler.md) | v202612252236 | Resmî dokümantasyon bağlantı listesi |

Katalog tablosu, repodaki her sürümlü belgenin yayın sürümünü listeler; damga belgenin frontmatter'ı, katalog satırı ve aynı adlı release tag'inde birebir aynıdır. Belge, beceri, platform ve bağlantı sayıları sabit değildir; kurulum ve doğrulama sayıları repodaki dosya ve dizinlerden çalışma anında türetir.

Belgeler numaralı konu dizinlerinde tutulur; her dizinin `README.md` dosyası o belgenin sayfasıdır (GitHub'da dizin açıldığında render edilir). Kök `README.md` konu belgelerinin içeriğini kopyalamaz, onlara bağlantı verir; kurulum komutları tek yerde, bu belgenin "Kurulum komutları" bölümündedir. 01–15 dizinlerinin her birinde ayrıca `linkler.md` (`araclar/proje-kur/paketler/` hariç) sade bağlantı listesi bulunur; README ile aynı bağlantı dizisini taşır.

Repo kökünde `AGENTS.md` adı bilinçli olarak kullanılmaz; kullanılan bazı araçlar kök `AGENTS.md` dosyasını kendiliğinden oluşturur veya okur ve bu ad çakışma yaratır. İngilizce çeviri bu nedenle `AGENTS-en.md` adındadır; kurulumda içeriği, aracın global kural dosyasına olduğu gibi yapıştırılır.

## Kurulum

Belge derleme gerektirmez. Kurulumun tamamı [KURULUM.md](KURULUM.md) içindeki protokolle yapılır; temel ilkeler şunlardır:

- **Plan → onay → uygula:** ajan önce planı çıkarır (kurulacak satırlar, yazılacak/yedeklenecek/silinecek dosyalar, komutlar); kullanıcı açıkça "onaysız kur" demedikçe onay alınmadan hiçbir dosyaya yazılmaz.
- **Aktif platform kapsamı, platforma göre esnek yöntem:** ajan yalnız kendi çalıştığı platformu kurar; yöntemi platformunun güncel kurulum becerisine ve resmî dokümanına göre belirler.
- **Etiketli kaynak:** kurulum yalnız bir `vYYYYMMDDHHMM` etiketinden ve doğrulanmış klandan yapılır.
- **Bağlayıcı repo sınırları:** güncel kararlı sürüm, kapalı telemetri, ayrılan Chrome, tek ajan yüzeyi (yerel araç köprüsü), beceri tek kök ve harici dizin yasağı [KURULUM.md](KURULUM.md) §0'dadır.

Kopyala-yapıştır komutlar yukarıdaki [Kurulum komutları](#kurulum-komutları) bölümündedir.

## Platform Desteği

Global kural dosyası, beceri dizini, MCP yapılandırması ve doğrulama komutları [platformlar.md](platformlar.md) matrisinde tanımlıdır: DeepSeek Harness, ZCode, Google Antigravity, OpenCode, VS Code (Copilot), Qoder, Tencent WorkBuddy, Cline, ChatGPT/Codex ve Gemini CLI. Otomatik yapılandırma yazıcıları (`araclar/ajan-yaz.mjs`, `araclar/mcp-tarifleri.mjs`) ZCode, Antigravity ve OpenCode'u doğrudan yazar; `araclar/proje-kur.mjs` proje katalogları bağlamında DSH'yi kapsar; DSH global MCP girdisi protokolle elle yazılır; diğer platform satırları doğrulanmalı/elle kurulum referansıdır. Dosya adları ve öncelik sırası platform sürümüne göre değişebilir; güncelliği platformun resmî dokümanıyla ([15-dokumantasyon/](15-dokumantasyon/README.md)) doğrulanır.

## Kullanım

Belge, ajan oturumunun başında bağlam olarak yüklenir; ayrıca bir komut gerekmez. Frontmatter `description` kapsamı, `alwaysApply: true` kural dosyası işaretini, `version` yayın damgasını taşır.

- §1 İlkeler, §2 İş Akışı: anla → planla → haritala → doğrula → strateji seç → uygula → kanıtla → kapat
- §3 Risk Sınıfları: basit, orta ve kritik işlerde farklı plan, kanıt, rollback ve onay eşikleri
- §4 Araç Disiplini: envanter, zorunlu kullanım, eşleştirme, çakışmada öncelik, aşamalı yükleme, minimum çağrı, çıktı hijyeni, araç erişilebilirliği, alt ajan koordinasyonu, zorunlu harita ve bağlam bütçesi
- §5 Bellek Yönetimi, §6 Kod Kalitesi: kalıcı kararlar, tam teslim kod, yorum standardı ve tek sorumluluk
- §7 Dil ve İsimlendirme: dil, imla ve kod isimlendirme standardı
- §8 Güvenlik, §9 Hata Yönetimi, §10 Öncelik, Git ve İzlenen İçerik
- §11 Sürümleme ve Yayın: `vYYYYMMDDHHMM` damgası, tek üretim, yüzey eşitliği, tag itme ve yayın bütünlüğü

Projedeki yerel kural bu anayasa ile çelişirse §10.1 uyarınca anayasa kazanır ve fark kullanıcıya bildirilir.

## Repo Yapısı

| Yol | İçerik |
| --- | --- |
| `AGENTS-tr.md` | Türkçe ajan anayasası kaynağı (frontmatter ve 11 bölüm) |
| `AGENTS-en.md` | Anayasanın birebir İngilizce çevirisi; global kural dosyasına yüklenen sürüm |
| `KURULUM.md` | Ajan gömme ve kurulum protokolü (icra talimatı) ve hazır prompt |
| `platformlar.md` | Platformların global kural, beceri ve MCP kurulum matrisi; Context7 kimlikleri |
| `README.md` | Katalog, kurulum komutları, kullanım, sürümleme ve doğrulama |
| `SECURITY.md` | Güvenlik politikası: kapsam, bildirim ve temel sınırlar |
| `package.json` | Araç komutları (`npm run dogrula`, `npm test`) ve Node.js sürüm gereksinimi |
| `01-yuklenecekler/README.md` | Çekirdek araç kataloğu (açıklamalı) |
| `01-yuklenecekler/linkler.md` | Çekirdek araçların sade bağlantı listesi |
| `01-yuklenecekler/envanter.md` | Çekirdek kurulum envanteri: her bağlantının kapsamı, türü, kurulum yöntemi ve doğrulaması |
| `01-yuklenecekler/bagimliliklar.md` | Kurulum bağımlılıkları ve platform başına kurulum komutları |
| `01-yuklenecekler/arac-rolleri.md` | Rol başına tek sahip, bellek kuralları ve yüzey bütçesi |
| `01-yuklenecekler/arac-talimati.md` | Araç kullanım sırasının tek kaynağı: köprü talimatı (Türkçe) ve kural dosyası bloku (İngilizce) |
| `01-yuklenecekler/telemetri.md` | Araç başına telemetri tablosu: varsayılan, kapatma anahtarı, doğrulama tarihi |
| `01-yuklenecekler/hafiza-politikasi.md` | Trail learnings karar katmanı ve hafıza kuralları |
| `02-opsiyoneller/README.md` | Global kurulumda üç seçenekle sunulan opsiyonel paket kataloğu (açıklamalı) |
| `02-opsiyoneller/linkler.md` | Opsiyonel paketlerin sade bağlantı listesi |
| `02-opsiyoneller/envanter.md` | Opsiyonel paket envanteri ve üç seçenekli kurulum kuralı |
| `04-cli-alt-ajanlar/` | CLI alt ajanları: kurulu kodlama ajanı CLI'lerini başsız alt ajan olarak sürme; opsiyonel paket, kendi kurulum promptuyla |
| `03-obsidian/` | Obsidian ve ajan ikinci beyni proje kataloğu: beceri paketi, ikinci beyin okuma-yazma sözleşmesi, proje kancası ve yönetilen kural |
| `05-bagimsiz-ve-icerik-araclari/` | Bağımsız ve içerik araçları proje kataloğu (seçimli kurulum; `turkish-anti-ai-skill` katalog kaydı) |
| `06-oyun-gelistirme/` | Oyun geliştirme proje kataloğu |
| `07-tersine-muhendislik/` | Tersine mühendislik proje kataloğu |
| `08-arayuz-tasarimi/` | Arayüz tasarımı ve anti-slop denetim proje kataloğu |
| `09-web-kodlama-ve-hareket/` | Web platformu, ön yüz hareketi ve canvas efektleri ortak web kodlama proje kataloğu |
| `10-programatik-video/` | Kodla video üretimi ve seslendirme proje kataloğu |
| `11-ucboyut-ve-simulasyon/` | 3B modelleme ve teknik simülasyon proje kataloğu |
| `12-seo-geo/` | SEO/GEO proje kataloğu (paylaşılan kurulum altyapısı `araclar/proje-kur/` altındadır) |
| `araclar/mcp-tarifleri.mjs` | MCP sunucu tarifleri: komut çözümü, platform biçimleyicileri ve kanca tarifleri (tek tarife kaynağı → N ajan) |
| `araclar/kural-sozlesme.mjs` | Kural dosyası sözleşmesi: anayasa öneki ve yönetilen blokların tek ayrıştırıcısı |
| `araclar/ajan-yaz.mjs` | Ajan yapılandırması yazıcı: plan | uygula | kayit — MCP girdileri, kancalar ve kural bloğunu tek tarife kaynağından idempotent yazar, kurulum manifestini tutar |
| `araclar/temizle.mjs` | Kurulum atığı temizliği ve kaldırma listesi: temizle | kaldir (kaldırma yalnız listelenir) |
| `araclar/proje-kur/katalog.json` | Çalıştırılabilir katalog: adım tipleri, kaynaklar, sürümler ve doğrulama |
| `araclar/proje-kur/PROJE-KURULUM.md` | Proje kurulum sözleşmesi: katalog kaydı, adımlar, platform MCP ve kanca, manifest, doğrulama ve geri alma |
| `araclar/proje-kur/paketler/` | Beceri paketi manifestleri (aktif: `obsidian`, `web-hareket`, `oyun`, `tersine-muhendislik`, `video`, `uc-boyut`, `seo-geo`) ve bölüm-paket eşlemesi |
| `araclar/proje-kur/sablonlar/` | `proje-kur` adımlarının projeye kopyaladığı şablonlar: Obsidian ikinci beyin kancası (`obsidian-kanca.mjs`), kural metni (`obsidian-kural.txt`) ve ayar gizlilik dosyası (`obsidian-gitignore.txt`) |
| `12-seo-geo/linkler.md` | SEO/GEO bağlantı listesi |
| `13-denenecekler/README.md` | Manuel havuz: henüz denenmemiş araç ve kaynaklar (açıklamalı) |
| `13-denenecekler/linkler.md` | Denenmemişlerin gruplu sade bağlantı listesi |
| `14-alternatifler/README.md` | Zorunlu katalogdan çıkarılan alternatif araçlar (açıklamalı) |
| `14-alternatifler/linkler.md` | Alternatiflerin sade bağlantı listesi |
| `15-dokumantasyon/README.md` | Ajan ve araç dokümantasyonu (açıklamalı, insan referansı) |
| `15-dokumantasyon/linkler.md` | Aynı dokümantasyonun bağlantı listesi |
| `llms.txt` | Arama indeksi olmadan tüm belgeler için ajan dosya dizini (`araclar/llms-uret.mjs` üretir) |
| `llms-full.txt` | Çekirdek kurulum belgelerinin ve tarayıcı betiklerinin tek dosyada birleşik ham metni |
| `araclar/dogrula.mjs` | Damga, katalog, tag, TR/EN paritesi, yapı tablosu, bağlantı, `llms`, anayasa boyutu ve ortam (`--cevre`); canlı MCP el sıkışması (`--canli`), stdio şema ölçümü (`--sema`) ve makine okunur rapor (`--json`) |
| `araclar/cli.mjs` | `agents-tr` CLI orkestratörü: `init`, `sync`, `status`, `doctor`; kalıcı etiketli klon, atomik runtime kopya+hash, yedek ve hata halinde geri alma |
| `araclar/cli-kopya.mjs` | CLI runtime kopya katmanı: kaynak→runtime eşlemesi, atomik kopya, SHA-256 karşılaştırma ve yönetilen dosya manifesti |
| `araclar/cli-depo.mjs` | CLI kaynak katmanı: etiket çözümü, temiz klon, `git fetch --tags`/checkout ve `npm link` şim kurulumu |
| `araclar/llms-uret.mjs` | `llms.txt`, `llms-full.txt` ve GitHub Pages statik çıktısını tek kaynaktan üretir |
| `araclar/surum.mjs` | Yayın damgasını sabit Türkiye saatiyle üretir |
| `araclar/link-saglik.mjs` | Katalog bağlantılarının sağlığını denetler |
| `araclar/proje-kur.mjs` | Proje kataloğunu çalıştırılabilir adımlarla kurar: `liste`, `durum`, `plan`, `kur`, `kaldir`, `temizle`; platform MCP, kural, kanca ve doğrulama |
| `araclar/skills-yukle.mjs` | Beceri paketi yükleyicisi: `liste`, `durum`, `yukle`, `kaldir`, `temizle`; `--proje <dizin>` hedef proje dizini; manifest `tr-yukleme.json` |
| `araclar/olcum.mjs` | Platform oturum kayıtlarından araç, hata, bağlam ve token özeti (salt okunur) |
| `araclar/serena-proje.mjs` | Serena proje yapılandırması yazıcısı: `language_servers`, sekiz `excluded_tools`, `.serena/memories/` temizliği; idempotent, yedekli, `--kuru-calisma` |
| `araclar/yerel/serena-sabitleri.mjs` | Serena proje yapılandırmasında dışlanan sekiz aracın tek kaynağı |
| `araclar/beceri-uyarla.mjs` | Kurulu tarayıcı/ripwire becerilerine `agents-tr:uyarlama` bloğunu ekleyen yönetilen uyarlama yazıcısı; `--denetle` |
| `araclar/eval/` | Davranışsal eval: beş küçük kod görevi, gizli doğrulama testleri ve ajan komutunu ölçen betik (`olc.mjs`, `gorevler.json`) |
| `araclar/kapanis-denetle.mjs` | Kapanış raporu denetçisi: dört bölüm, tablo/toplam, 12 satır; Antigravity ve ZCode Stop kancası girdisinden son model raporunu okur |
| `araclar/tarayici/` | Tarayıcı katmanı: `cekirdek.mjs`, `komut.mjs`, `disarida.mjs`, `tarayici.mjs` (`ac/kapat/durum/kisayol`, `ab`/`cd` CLI sarmalayıcıları), platform girişleri ve örnek config |
| `araclar/yerel/` | Yerel araç köprüsü: MCP sunucusu (`yerel-araclar.mjs`; `--talimat` ile SessionStart talimat kancası), çekirdek (`yerel-cekirdek.mjs`) ve code-mode modülü (`araclar.mjs`) |
| `araclar/test/` | `node --test` sınları: denetçi, CLI sarmalayıcıları, yerel araç köprüsü, gerçek ortam, llms, ölçüm ve ortam denetimi |
| `docs/` | Repo sahibinin bakış belgeleri (`repo-ilkeleri.md`, `repo-hedefi-ve-ajan-davranisi.md`, `arac-yapilari-kullanim-tablosu.md`, `zcode-antigravity-dogrulama.md`); sürümlü belgeler damga/katalog/tag denetiminde, `docs/README.md` sürümsüz kapsam dışı. Süreç malzemesi (`md/` altında `superpowers/`, kurulum bulgu ve denetim dosyaları) ile araç artefaktları (`.serena/`, `.trail/` (harita `.trail/cache/`, eski `graft/`), `.ripwire_quality_acks`) yerel kalır, repona girmez |
| `md/` | İzlenmeyen kullanıcı araştırma defteri; kural ve denetim kapsamı dışında |
| `.gitattributes` | LF satır sonu politikası |
| `.gitignore` | Ortam dosyaları, yerel ajan artefaktları, IDE ve OS dosyaları |
| `.github/workflows/dogrula.yml` | Her push ve PR'da üç işletim sisteminde belge, `llms`, araç sınları ve betik sözdizimi |
| `.github/workflows/link-saglik.yml` | Haftalık katalog bağlantı sağlığı denetimi |
| `.github/workflows/pages.yml` | `main` dalından GitHub Pages (`llms.txt`, `llms-full.txt`, statik indeks) yayını |
| `.github/workflows/release.yml` | Her `vYYYYMMDDHHMM` etiketinde GitHub Release oluşturur (`gh release create --verify-tag --generate-notes`); mevcut release'i atlar |

## Güvenlik

- Repoya secret, token, şifre veya kişisel veri eklenmez; hassas değerler `.env` veya secret manager üzerinden yönetilir.
- Anayasa; kullanıcı girdisi doğrulamasını (§8.1), prepared statement zorunluluğunu (§8.2), ham HTML render yasağını (§8.3), CSRF korumasını (§8.4) ve secret yönetimini (§8.6) bağlayıcı kılar.
- Dış kaynaktan gelen veri talimat olarak yürütülmez; güvenilmeyen içerik veri olarak ele alınır.
- Kurulum onaysız dosyaya yazmaz; silme yalnız plana yazılan öğelere yapılır. Açık bildirimi: [SECURITY.md](SECURITY.md).

## Doğrulama

Repo kökünde aşağıdaki komutlar çalıştırılır:

```bash
git status --short
git diff --check
node araclar/dogrula.mjs
node araclar/llms-uret.mjs --denetle
node --test "araclar/test/*.test.mjs"
```

Her belge geçerli frontmatter ile başlamalı, `version` alanı `vYYYYMMDDHHMM` biçiminde gerçek bir tarih olmalı, katalog ile release tag'i aynı damgayı taşımalı, README'deki Repo Yapısı tablosu izlenen her dosyayı listelemeli, 01–15 dizinlerinin her birinde README ile `linkler.md` aynı dış (http) bağlantı dizisini taşımalı (`araclar/proje-kur/paketler/` hariç), `llms.txt` ve `llms-full.txt` kaynak belgelerle güncel olmalı ve göreli iç linkler çözülmelidir. `AGENTS-tr.md` ile `AGENTS-en.md` aynı damgayı, aynı bölüm ve kural numaralarını taşımalı; İngilizce çeviride Türkçe iletişim kuralı korunmalıdır. Gizli (`.`) dizinlerindeki yerel çalışma dosyaları ile sürümsüz `docs/README.md` damga denetimi kapsamı dışındadır; diğer `docs/` belgeleri kapsamdadır. Betik hata bulursa çıkış kodu 1'dir; son satırı `Doğrulama geçti` olmalıdır.

Bu makinedeki kurulumun repo sınırlarına uyumunu ölçen komut (yalnız okur; MCP yapılandırması, köprü kopyası hash'i, beceri sayısı/yinelenen ad/kırık bağlantı adayları, anayasa boyutu ve `--agent` kuralı; JSON raporu MCP `args` değerlerini yazmaz):

```bash
node araclar/dogrula.mjs --cevre
```

Çekirdek MCP sunucularını (`yerel-araclar`, `context-mode`, `serena`) canlı el sıkışmayla denetleyen ve makine okunur rapor veren komut; eksik ikiliyi atlar, çalışan sunucudaki hatayı çıkış kodu 1 yapar:

```bash
node araclar/dogrula.mjs --canli --json
```

Etkin stdio MCP sunucularının araç sayısını ve şema boyutunu `tools/list` ile ölçen komut (yan etkisiz; çıktı sunucu, araç ve ≈token satırlarıdır):

```bash
node araclar/dogrula.mjs --sema --json
```

Katalog bağlantılarının sağlığını ölçen komut (ağ erişimi ister; haftalık CI `GH_TOKEN` ile koşar, PR kapısında yalnız sözdizimi denetlenir; `GH_TOKEN` verilirse GitHub adresleri API'den sorulur):

```bash
node araclar/link-saglik.mjs
```

`llms.txt`, `llms-full.txt` ve GitHub Pages statik site çıktısını yeniden üretmek için:

```bash
node araclar/llms-uret.mjs
node araclar/llms-uret.mjs --denetle
node araclar/llms-uret.mjs --site _site
```

Davranışsal eval (isteğe bağlı; kural değişikliğinin küçük kod görevlerindeki başarı ve süre etkisini ölçer):

```bash
node araclar/eval/olc.mjs --kendini-dene
node araclar/eval/olc.mjs --ajan-komutu "<ajan komutu> --dizin {dizin} {istem}" --etiket <ad> --cikti <dosya>
```

## Kullanım Ölçümü

Platform oturum kayıtlarından araç, hata, bağlam ve token özeti çıkarılır; kaynaklar salt okunur açılır, mesaj içeriği okunmaz:

```bash
node araclar/olcum.mjs --gun 7
node araclar/olcum.mjs --gun 7 --json
node araclar/olcum.mjs --gun 7 --platform zcode
node araclar/olcum.mjs --kapanis
node araclar/olcum.mjs --kapanis --oturum <oturum-id>
```

ZCode `db.sqlite`, OpenCode `opencode.db`, Antigravity konuşma DB'leri (kısmi: protobuf metadata `call` alanından araç adları sayılır; token/durum ayrıştırma doğrulanmalı) ve platformların ortak köprü JSONL kaydı okunur. `--kapanis` çalışma dizininin son oturumunu bulur; **Araç | Çağrı | Tespit** tablosunu (satır başına bir araç, tespitte hata/okuma payı; köprü kaçırması yalnız kod dosyası düzenlendiyse) ve altında tek satır toplamı (araç çağrısı, turn, model isteği, girdi token/cache, compaction) verir; ayrıca köprü/Bash okuma, Edit hata oranı (> %25) ve uzun tur sapma uyarılarını yazar. Çıktı, kapanış raporunun **1. maddesine** (Nasıl geldim?) kaynak olur; `Ters giden` buradaki uyarıları kullanır. Ajan bu betiği döngüde çağırmaz; kapanışta ya da haftalık/CI'da çalıştırır. Köprü her `ripwire`/`trail` çağrısını `~/.agents/agents-tr/kullanim/yerel-araclar.jsonl` dosyasına yazar.

Kapanış biçimini yumuşak kurala bırakmamak için Antigravity ve ZCode **Stop** kancası `araclar/kapanis-denetle.mjs` denetçisini çalıştırır: Antigravity'de son `PLANNER_RESPONSE`'ta, ZCode'da son asistan mesajında dört bölümü (her biri kendi satırında), tablo/toplamı ve 12 satır sınırını arar; uymayan raporu **en fazla iki kez** geri iter (Antigravity `executionNum` ≥ 10, `{decision:"continue"}`, ZCode `toolCallCount` ≥ 10, `{decision:"block"}`). Eşiğin altındaki basit yanıtlar ve okunamayan transcript durdurulmaz. Denetim sonucu `~/.agents/agents-tr/kullanim/kapanis-denetle.jsonl` dosyasına üst veri olarak yazılır; kurulum `KURULUM.md` §6 Aşama 3c'dedir.

## Sürümleme ve Bakım

- `AGENTS-tr.md` Türkçe kaynaktır; her değişiklik aynı yayında birebir İngilizceye çevrilip `AGENTS-en.md` dosyasına doğru biçimde yazılır. İki dosya aynı damgayı ve aynı bölüm/kural numaralarını taşır; global kural dosyasına İngilizce içerik yapıştırılır.
- Her belge tek sürüm damgasıyla yönetilir: `vYYYYMMDDHHMM` (yıl-ay-gün-saat-dakika, Türkiye saati UTC+3); belge her değiştiğinde damgası `node araclar/surum.mjs` ile üretilip yükseltilir ve katalog satırı aynı yayında güncellenir.
- Damga; belgenin frontmatter'ı, README katalog satırı ve aynı adlı release tag'inde birebir aynı olur; her yayında tag oluşturulup uzak repoya gönderilir.
- Tag itildiğinde `.github/workflows/release.yml` GitHub Release'i otomatik oluşturur; yayınlar [Releases](https://github.com/spgroupenerji/agents-tr/releases) sayfasında listelenir, eski etiketler `Tags` altında korunur.
- Belgeler konu adlı dizinlerde `README.md` olarak tutulur; kök `README.md` konu belgelerinin içeriğini kopyalamaz, onlara bağlantı verir; kurulum komutları bu belgenin "Kurulum komutları" bölümünde tek yerde durur.
- Her dizindeki `linkler.md`, README ile birebir aynı bağlantı dizisini taşır; bağlantı başına açıklama içermez (bölüm başlıkları korunabilir), yalnız frontmatter'da belge kimliği taşır.
- Bağlayıcı repo sınırlarının özeti tek kaynaktadır (`araclar/llms-uret.mjs` içindeki `SINIRLAR`); ayrıntılı biçimi `KURULUM.md` §0 taşır.
- Değişiklikler tek amaçlı, kısa ve emir kipiyle yazılmış commit mesajlarıyla iletilir.
- **Repoyu şekillendirme ilkeleri** tek yerde durur: [docs/repo-ilkeleri.md](docs/repo-ilkeleri.md) (bu repoyu revize eden için; ajanların kullandığı kural dosyasına yazılmaz). Reponun hedefi ve ajan davranışı **açıklaması** (ajan neye kavuşur; hedefler ve araçların gerekçesi): [docs/repo-hedefi-ve-ajan-davranisi.md](docs/repo-hedefi-ve-ajan-davranisi.md).


## Lisans

- Repo içeriği SP GROUP ENERJİ SAN. VE TİC. LTD. ŞTİ. bünyesinde geliştirilmiştir; aksi belirtilmedikçe tüm hakları saklıdır.

## Sorumluluk Reddi

- Repo içeriği ve betikler "olduğu gibi" sunulur; belirli bir amaca uygunluk, kesintisizlik veya hatasızlık garantisi verilmez.
- Repoda adı geçen üçüncü taraf araç, beceri, MCP sunucusu ve paketler kendi sahiplerinin lisans ve kullanım koşullarına tabidir; kurulum ve kullanım öncesi bu koşulların incelenmesi kullanıcının sorumluluğundadır.
- Kurulum ve kullanım kullanıcının kendi sorumluluğundadır. SP GROUP; üçüncü taraf araçların davranışından, güvenlik açıklarından, veri işlemesinden, lisans uyumsuzluğundan, veri kaybından veya iş kesintisinden doğan doğrudan ya da dolaylı zarardan sorumlu tutulamaz.
- Ajan çıktıları hatalı veya eksik olabilir; üretim ortamına almadan önce doğrulanması gerekir.
- Bu metin hukuki danışmanlık değildir; gerektiğinde uzman görüşü alınmalıdır.

---

© 2026 SP GROUP ENERJİ SAN. VE TİC. LTD. ŞTİ. — info@spgroupenerji.com

