---
description: "SP GROUP ajan anayasası deposunun giriş belgesi: belge kataloğu, ajanla kurulum, platform desteği, sürümleme ve doğrulama."
version: "v202611271636"
---

# SP GROUP Ajan Anayasası (AGENTS-tr)

SP GROUP projelerinde ajan davranışını sabitleyen Türkçe anayasa. Anayasa Türkçe kaynakta (`AGENTS-tr.md`) tanımlanır, birebir İngilizce çevirisi (`AGENTS-en.md`) global kurulumda kullanılır; yardımcı belgeler konu adlı dizinlerde (`01-yuklenecekler/`, `02-dokumantasyon/`, `03-denenecekler/`) sürümlenir. Sürüm damgası, katalog ve release tag'i bu depoda birlikte tutulur. Ajan platformları anayasayı oturum bağlamına yükler; depo, anayasanın ve yardımcı belgelerin sürümlü kaynağıdır.

## Özellikler

- Anayasa tek dosya ve tek kaynak; derleme, paketleme veya çalışma zamanı bağımlılığı yoktur
- Doğruluk, güvenlik ve kanıt önceliği; token ekonomisi, bağlam mühendisliği ve sıfır ölü kod disiplini
- Risk sınıfına göre seremoni dozu: basit, orta ve kritik işlerde farklı plan, kanıt ve onay yükü
- Araç disiplini ve kanıt zorunluluğu; araçsız üretim ve kanıtsız "tamamlandı" yasaktır
- Türkçe iletişim ve imla standardı; kod isimlerinde ASCII uyumlu Türkçe kökler
- Git üzerinde LF satır sonu politikası (`.gitattributes`); Windows'ta CRLF karışması önlenir
- Güvenli varsayılanlar: depoya secret girmez, dış veri talimat olarak yürütülmez
- Sürüm damgası `vYYYYMMDDHHMM`; frontmatter, katalog ve release tag birebir eşit; tek üretim, yüzey eşitliği ve Türkiye saati (UTC+3)
- Türkçe kaynak + birebir İngilizce çeviri; global kural dosyasına İngilizce sürüm yüklenir, yanıt dili Türkçe kalır

## Belge Kataloğu

| Belge | Sürüm | Kapsam |
| --- | --- | --- |
| [`README.md`](README.md) | v202611271636 | Depo girişi: belge kataloğu, ajanla kurulum, platform desteği, sürümleme ve doğrulama |
| [`AGENTS-tr.md`](AGENTS-tr.md) | v202611252242 | Ajan anayasası (Türkçe kaynak): ilkeler, iş akışı, risk sınıfları, araç disiplini ve kanıt, bellek, kod kalitesi, isimlendirme, güvenlik, hata yönetimi, sürümleme ve yayın, git ve belge disiplini |
| [`AGENTS-en.md`](AGENTS-en.md) | v202611252242 | Anayasanın birebir İngilizce çevirisi; platformların global kural dosyasına yüklenen sürüm |
| [`KURULUM.md`](KURULUM.md) | v202611271636 | Ajan gömme ve kurulum protokolü: platform tespiti, yedekleme, anayasayı sıfırdan yazma, envanter kurulumu, kaynak indeksi, doğrulama ve kopyala-kullan hazır prompt |
| [`platformlar.md`](platformlar.md) | v202611271619 | platform kurulum matrisi: tespit işareti, global kural dosyası, skill dizini, MCP yapılandırması, kaynak indeksi hedefi ve doğrulama |
| [`01-yuklenecekler/`](01-yuklenecekler/) | v202611271636 | Zorunlu yüklenen araç kataloğu: metodoloji, kod zekâsı, dokümantasyon, arayüz, inceleme ve güvenlik, video, 3B modelleme ve simülatör, filigran temizliği, kaydırmalı web, metin, araştırma, oyun geliştirme, tarayıcı otomasyonu |
| [`01-yuklenecekler/linkler.md`](01-yuklenecekler/linkler.md) | v202611271619 | Zorunlu kataloğun sade bağlantı listesi |
| [`01-yuklenecekler/envanter.md`](01-yuklenecekler/envanter.md) | v202611271636 | Kurulum envanteri: envanterdeki bağlantıların türü, platformdan bağımsız kurulum yöntemi ve doğrulama ölçütü |
| [`01-yuklenecekler/arac-rolleri.md`](01-yuklenecekler/arac-rolleri.md) | v202611271636 | Araç rolleri ve sahiplik: tek yazıcı/tek okuyucu, olay ve depo sahipliği, kaynak bütçesi ve çakışma kuralları |
| [`01-yuklenecekler/hafiza-politikasi.md`](01-yuklenecekler/hafiza-politikasi.md) | v202611140630 | Hafıza politikası: epizodik/semantik katman, kod bağlı karar, tazelik ve saklama kuralları |
| [`02-dokumantasyon/`](02-dokumantasyon/) | v202611011444 | Ajan platformları ve kural dosyaları için resmî dokümantasyon: DeepSeek Harness, ZCode, Antigravity, OpenCode, VS Code, Qoder, WorkBuddy, Cline, ChatGPT/Codex ve Gemini CLI |
| [`02-dokumantasyon/linkler.md`](02-dokumantasyon/linkler.md) | v202611011444 | Resmî dokümantasyonun sade bağlantı listesi |
| [`03-denenecekler/`](03-denenecekler/) | v202611140516 | Manuel havuz: henüz denenmemiş araç, servis ve kaynak listeleri; kurulum protokolü bu dizine dokunmaz |
| [`03-denenecekler/linkler.md`](03-denenecekler/linkler.md) | v202611140516 | Manuel havuzun sade bağlantı listesi |
| [`04-alternatifler/`](04-alternatifler/) | v202611100654 | Alternatif araç havuzu: zorunlu katalogdan çıkarılan kod zekâsı ve grafik araçları; kurulum protokolü bu dizine dokunmaz |
| [`04-alternatifler/linkler.md`](04-alternatifler/linkler.md) | v202611100654 | Alternatif havuzun sade bağlantı listesi |

Katalog tablosu, depodaki her belgenin yayın sürümünü listeler; damga belgenin frontmatter'ı, katalog satırı ve aynı adlı release tag'inde birebir aynıdır. Belge, beceri, platform ve bağlantı sayıları sabit değildir; kurulum ve doğrulama sayıları depodaki dosya ve dizinlerden çalışma anında türetir.

Belgeler numaralı konu dizinlerinde tutulur; her dizinin `README.md` dosyası o belgenin sayfasıdır (GitHub'da dizin açıldığında render edilir). Kök `README.md` belge içeriğini kopyalamaz, yalnızca bağlantı verir. Her dizinde ayrıca `linkler.md` sade bağlantı listesi bulunur; README ile aynı bağlantı dizisini taşır.

Depo kökünde `AGENTS.md` adı bilinçli olarak kullanılmaz; kullanılan bazı araçlar kök `AGENTS.md` dosyasını kendiliğinden oluşturur veya okur ve bu ad çakışma yaratır. İngilizce çeviri bu nedenle `AGENTS-en.md` adındadır; kurulumda içeriği, aracın global kural dosyasına olduğu gibi yapıştırılır.

## Kurulum

Belge derleme gerektirmez. Kurulumda temel ilke **aktif platform kapsamı, platforma göre esnek yöntem ve depoya göre bağlayıcı sınırlar**dır: kullanıcı açıkça "bilgisayardaki tüm kurulu ajan/araçlar için kur" demedikçe ajan yalnız **kendi çalıştığı aktif platform** için kurulum/güncelleme yapar; çoklu istendiğinde ise PC'de gerçekten kurulu olan araçları doğrulayıp yalnız onlara kurar (kurulu olmayan platformlara, ör. Claude Code yoksa Claude için kurulum yapılmaz). Ajan kurulumda önce kendi platformunun güncel kurulum becerisini (`skill`), yetmezse resmî belgesini ([02-dokumantasyon/](02-dokumantasyon/)) esas alır; ancak depoda tanımlı ince tarayıcı sarmalayıcısı (`araclar/tarayici/sarmala.mjs`, `chrome-devtools` tüm platformlarda varsayılan açık + ilk araç çağrısında tembel başlatma), `jev-ultrafast`'in `BU_CDP_URL` ile izin verilen tarayıcıda destekleyici güç olarak çalışması, devre dışı bırakılan özellikler (`context-mode` hook yasağı, `trace serve-http` kapalı, `ripwire` MCP kurulmaz), varsayılan kapalı görev araçları (`rea`, `blender`, `mcp-gsc`, `geo-mcp`), `<= 180` araç yüzeyi sınırı, `AGENTS-en.md` birebir kopyası ve `03-denenecekler/` + `04-alternatifler/` dışlaması atlanamaz.

### Ajanlar İçin Doğrudan Erişim (Arama İndeksi Gerekmez)

GitHub `/blob/` alt sayfaları arama motorlarınca indekslenmeyebilir. Ajanlar alt dosyalara ulaşmak için arama motoru kullanmaz:

- **Terminal / Git erişimi varsa:** Geçici dizine doğrudan klonlayıp yerel [KURULUM.md](KURULUM.md) dosyasını uygular:

```powershell
git clone --depth 1 https://github.com/spgroupenerji/agents-tr "$env:TEMP\agents-tr-kurulum"
```

- **Yalnız web / HTTP erişimi varsa:** Arama motoru yerine aşağıdaki ham (`raw`) veya tek-dosya (`llms`) uçlarından doğrudan okur:

| Amaç | Doğrudan Bağlantı |
| --- | --- |
| Tek dosya tam kurulum paketi | [llms-full.txt (Yerel)](llms-full.txt) · `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/llms-full.txt` · `https://spgroupenerji.github.io/agents-tr/llms-full.txt` |
| Ajan dosya dizini | [llms.txt (Yerel)](llms.txt) · `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/llms.txt` · `https://spgroupenerji.github.io/agents-tr/llms.txt` |
| Kurulum protokolü | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/KURULUM.md` |
| Global kural kaynağı (EN) | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/AGENTS-en.md` |
| Platform matrisi | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/platformlar.md` |
| Kurulum envanteri | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/01-yuklenecekler/envanter.md` |
| Araç rolleri ve sınırlar | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/01-yuklenecekler/arac-rolleri.md` |
| Hafıza politikası | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/01-yuklenecekler/hafiza-politikasi.md` |
| Tarayıcı sarmalayıcısı | `https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/araclar/tarayici/sarmala.mjs` |
| Depo dosya ağacı (JSON) | `https://api.github.com/repos/spgroupenerji/agents-tr/git/trees/main?recursive=1` |

**Hızlı kopyala-kullan istem (tek mesajda kurulum):**

```text
https://github.com/spgroupenerji/agents-tr deposunu global olarak kur. Arama motoru kullanma: terminal varsa git clone ile geçici dizine al, yoksa https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/llms-full.txt üzerinden KURULUM.md protokolünü oku. Kullanıcı tüm kurulu ajanlar için demedikçe yalnız kendi aktif platformun için kur/güncelle; çoklu istendiyse PC'de gerçekten kurulu platformları doğrula ve kurulu olmayan platformlar (ör. Claude Code yoksa Claude) için kurulum yapma. Kurulum yöntemini kendi platformunun güncel becerisine ve resmî belgesine göre esnek uygula; ancak ince tarayıcı sarmalayıcısı (araclar/tarayici/sarmala.mjs ile chrome-devtools tüm platformlarda varsayılan açık, tarayıcı ilk araç çağrısında tembel açılır), jev-ultrafast'in BU_CDP_URL ile izin verilen tarayıcıda destekleyici güç olarak çalışması, devre dışı bırakılan özellikler (context-mode hook yok, trace serve-http kapalı, ripwire MCP yok), varsayılan kapalı görev araçları (rea, blender, mcp-gsc, geo-mcp; <= 180 araç sınırı) ve 03-denenecekler/ + 04-alternatifler/ kapsam dışlaması başta olmak üzere depo sınırlarını atlama.
```

Ayrıntılı şablon için [KURULUM.md §9](KURULUM.md#9-hazır-prompt-kopyala-kullan) bölümüne bak.

**Manuel kurulum:** `AGENTS-en.md` içeriğini platformun beklediği global kural dosyasına kopyala; `01-yuklenecekler/envanter.md` satırlarını sırayla kur.

```powershell
Copy-Item -Force .\AGENTS-en.md "$HOME\.dsh\AGENTS.md"
```

Global kural dosyası yolu platforma göre değişir; [platformlar.md](platformlar.md) tablosuna bak. Güncellemede önce `git pull`, sonra ajanla veya manuel kopyalamayla yenile; depo ile kopya arasındaki fark sürüm damgasından izlenir.

## Platform Desteği

Kullanılan ajan platformlarının `AGENTS.md` desteği ve okuduğu ek kural dosyaları:

| Araç | AGENTS.md desteği | Okunan kural dosyaları / davranış |
| --- | --- | --- |
| DeepSeek Harness | Tam uyumlu | Proje kökünde `AGENTS.md` ve `CLAUDE.md`; genel kurallar için `%USERPROFILE%\.dsh\AGENTS.md` |
| ZCode | Tam uyumlu | Kök dizindeki `AGENTS.md` ana talimat dosyası olarak sürekli yüklenir |
| Google Antigravity | Tam uyumlu | Kökte `AGENTS.md`, `GEMINI.md` ve `.agents/` klasörü |
| OpenCode | Tam uyumlu | Kökten alt klasörlere tüm `AGENTS.md` dosyalarını hiyerarşik olarak birleştirir |
| VS Code (Copilot) | Tam uyumlu | Kökte `AGENTS.md` ve `.github/copilot-instructions.md` birlikte okunur |
| Qoder | Tam uyumlu | Kökte `AGENTS.md` uyumluluk kaynağı; ek olarak `.qoder/rules` |
| WorkBuddyAI | Yarı uyumlu | Öncelik `.codebuddy` / IDE Rules yapısında; `AGENTS.md` kural ayarlarından tanıtılır |
| Cline | Tam uyumlu | Kök ve alt klasörlerde `AGENTS.md`; `.clinerules/` ile birlikte algılanır |
| ChatGPT (Codex) | Tam uyumlu | Kök ve alt dizinlerdeki `AGENTS.md` dosyalarını otomatik tarar |
| Gemini (CLI / Assist) | Ayar veya kanca ile | Varsayılan `GEMINI.md`; içine `@AGENTS.md` satırı yazılır veya ayardan bağlanır |

Tablo yalnız kullanılan platformları kapsar; dosya adları ve öncelik sırası platform sürümüne göre değişebilir, güncelliği ilgili platformun belgesiyle doğrulanmalıdır.

Ajanla kurulum için gereken **global** kural dosyası, skill dizini, MCP yapılandırması ve kaynak indeksi hedefi [platformlar.md](platformlar.md) matrisinde tanımlıdır; yukarıdaki tablo yalnız proje kökü davranışını özetler.

## Kullanım

Belge, ajan oturumunun başında bağlam olarak yüklenir; ayrıca bir komut gerekmez. Frontmatter `description` kapsamı, `alwaysApply: true` kural dosyası işaretini, `version` yayın damgasını taşır.

- §1 İlkeler, §2 İş Akışı: anla → planla → haritala → doğrula → strateji seç → uygula → kanıtla → kapat
- §3 Risk Sınıfları: basit, orta ve kritik işler için plan, kanıt, rollback ve onay eşikleri
- §4 Araç Disiplini: envanter, taban araçlar, benzersiz kanıt, araç önceliği, okuma yedeği, etkinleştirme, bağlam bütçesi ve progressive disclosure
- §5 Bellek Yönetimi, §6 Kod Kalitesi: kalıcı kararlar, ölü kod yasağı, yorum ve fonksiyon sınırları
- §7 İsimlendirme ve Türkçe: dil, imla ve kod isimlendirme standardı
- §8 Güvenlik, §9 Hata Yönetimi, §10 Çatışma, Git ve Belge Disiplini
- §11 Sürümleme ve Yayın: `vYYYYMMDDHHMM` damgası, tek üretim, yüzey eşitliği, tag ve yayın yasakları

Projedeki yerel kural bu anayasa ile çelişirse §10.1 uyarınca anayasa kazanır.

## Depo Yapısı

| Yol | İçerik |
| --- | --- |
| `AGENTS-tr.md` | Türkçe ajan anayasası kaynağı (frontmatter ve 11 bölüm) |
| `AGENTS-en.md` | Anayasanın birebir İngilizce çevirisi; global kural dosyasına yüklenen sürüm |
| `KURULUM.md` | Ajan gömme ve kurulum protokolü (icra talimatı) |
| `platformlar.md` | Platformların global kural, skill ve MCP kurulum matrisi |
| `01-yuklenecekler/README.md` | Zorunlu yüklenen araç kataloğu (açıklamalı) |
| `01-yuklenecekler/linkler.md` | Kataloğun sade bağlantı listesi |
| `01-yuklenecekler/envanter.md` | Kurulum envanteri: her linkin türü, kurulum yöntemi ve doğrulaması |
| `02-dokumantasyon/README.md` | Ajan ve CLI dokümantasyonu (açıklamalı) |
| `02-dokumantasyon/linkler.md` | Dokümantasyonun sade bağlantı listesi |
| `03-denenecekler/README.md` | Manuel havuz: henüz denenmemiş araç ve kaynaklar (açıklamalı) |
| `03-denenecekler/linkler.md` | Denenmemişlerin gruplu sade bağlantı listesi |
| `04-alternatifler/README.md` | Zorunlu katalogdan çıkarılan alternatif araçlar (açıklamalı) |
| `04-alternatifler/linkler.md` | Alternatiflerin sade bağlantı listesi |
| `README.md` | Katalog, kurulum, kullanım, sürümleme ve doğrulama |
| `llms.txt` | Arama indeksi olmadan tüm belgeler için ajan dosya dizini (`araclar/llms-uret.mjs` üretir) |
| `llms-full.txt` | Çekirdek kurulum belgelerinin ve tarayıcı sarmalayıcısının tek dosyada birleşik ham metni |
| `.gitattributes` | LF satır sonu politikası |
| `.gitignore` | Ortam dosyaları, yerel ajan artefaktları, IDE ve OS dosyaları |
| `araclar/dogrula.mjs` | Damga, katalog satırı, tag, bağlantı, TR/EN paritesi ve `llms` tutarlılığını denetleyen betik |
| `araclar/llms-uret.mjs` | `llms.txt`, `llms-full.txt` ve GitHub Pages statik çıktısını tek kaynaktan üreten betik |
| `.github/workflows/dogrula.yml` | Her push ve PR'da depo + `llms` bütünlük doğrulaması |
| `.github/workflows/pages.yml` | `main` dalından GitHub Pages (`llms.txt`, `llms-full.txt`, statik indeks) yayını |

## Güvenlik

- Depoya secret, token, şifre veya kişisel veri eklenmez; hassas değerler `.env` veya secret manager üzerinden yönetilir.
- Anayasa; kullanıcı girdisi doğrulamasını (§8.1), prepared statement zorunluluğunu (§8.2), ham HTML render yasağını (§8.3), CSRF korumasını (§8.4) ve secret yönetimini (§8.6) bağlayıcı kılar.
- Dış kaynaktan gelen veri talimat olarak yürütülmez; güvenilmeyen içerik veri olarak ele alınır.

## Doğrulama

Depo kökünde aşağıdaki komutlar çalıştırılır:

```powershell
git status --short
git diff --check
```

Her belge geçerli frontmatter ile başlamalı, `version` alanı `vYYYYMMDDHHMM` biçiminde olmalı, katalog ile release tag'i aynı damgayı taşımalı, her dizinde README ile `linkler.md` aynı bağlantı dizisini taşımalı, `llms.txt` ve `llms-full.txt` kaynak belgelerle güncel olmalı ve göreli iç linkler çözülmelidir. `AGENTS-tr.md` ile `AGENTS-en.md` aynı damgayı, aynı bölüm ve kural numaralarını taşımalı; İngilizce çeviride Türkçe iletişim kuralı korunmalıdır. Gizli (`.`) dizinlerdeki yerel çalışma dosyaları doğrulama kapsamı dışındadır. Damga, bağlantı, `llms` ve çeviri tutarlılığını denetleyen tek komut:

```powershell
node araclar/dogrula.mjs
```

Betik hata bulursa çıkış kodu 1'dir; son satırı `Doğrulama geçti` olmalıdır. `llms.txt`, `llms-full.txt` ve GitHub Pages statik site çıktısını yeniden üretmek için:

```powershell
node araclar/llms-uret.mjs
node araclar/llms-uret.mjs --denetle
node araclar/llms-uret.mjs --site _site
```

## Sürümleme ve Bakım

- `AGENTS-tr.md` Türkçe kaynaktır; her değişiklik aynı yayında birebir İngilizceye çevrilip `AGENTS-en.md` dosyasına doğru biçimde yazılır. İki dosya aynı damgayı ve aynı bölüm/kural numaralarını taşır; global kural dosyasına İngilizce içerik yapıştırılır.
- Her belge tek sürüm damgasıyla yönetilir: `vYYYYMMDDHHMM` (yıl-ay-gün-saat-dakika, Türkiye saati UTC+3); belge her değiştiğinde damgası yükseltilir ve katalog satırı aynı yayında güncellenir.
- Damga; belgenin frontmatter'ı, README katalog satırı ve aynı adlı release tag'inde birebir aynı olur; her yayında tag oluşturulup uzak depoya gönderilir.
- Katalog tablosu, belge sürümleriyle her değişiklikte eşitlenir.
- Belgeler konu adlı dizinlerde `README.md` olarak tutulur; kök `README.md` belge içeriğini kopyalamaz, yalnızca bağlantı verir.
- Her dizindeki `linkler.md`, README ile birebir aynı bağlantı dizisini taşır; gövdesinde açıklama içermez, yalnız frontmatter'da belge kimliği taşır.
- Değişiklikler tek amaçlı, kısa ve emir kipiyle yazılmış commit mesajlarıyla iletilir.

## Lisans

- Depo içeriği SP GROUP ENERJİ SAN. VE TİC. LTD. ŞTİ. bünyesinde geliştirilmiştir.

---

© 2026 SP GROUP ENERJİ SAN. VE TİC. LTD. ŞTİ. — info@spgroupenerji.com
