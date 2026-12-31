---
description: "CLI alt ajanları: makinede kurulu kodlama ajanı CLI'lerini (agy, opencode, qodercli, cline) başsız ve salt okunur çalıştıran tek dosya araç (durum, sor, kur, kaldir, kayit) ve her CLI için ayrı adlı ev sahibi alt ajan tanımları (agy-alt-ajan, opencode-alt-ajan, qodercli-alt-ajan, cline-alt-ajan; normal ajanın bütün araçlarıyla çalışır, ek görevi ikinci görüş). Opsiyonel paket; kendi kurulum promptuyla eklenir."
version: "v202701010235"
---

# 04. CLI Alt Ajanları

> **Durum (2026-12-20):** mekanizma hazır; **her CLI için ayrı adlı birer alt ajan** tanımlanır: `agy-alt-ajan`, `opencode-alt-ajan`, `qodercli-alt-ajan`, `cline-alt-ajan` (ZCode'da `~/.zcode/agents/<ad>.md`; Antigravity ve OpenCode için aynı adlar kendi dizinlerinde). Bu makinede yalnız `agy` 1.6.1 kurulu; **tanım yalnız kurulu ve seçilen CLI için yazılır** — `agy-alt-ajan.md` kuruldu; etkin tanım `agy-alt-ajan.md`'dir; eski tek `cli-alt-ajan.md` etkin değil ve kaldırılmıştır; kurulu olmayan üç CLI için tanım yoktur (ölçüm 2026-12-20). Alt ajanlar **normal ajanın bütün araçları ve yetkileriyle** çalışır; ek görevleri kendi CLI'leriyle ikinci görüştür. Yeni adlar ZCode araç listesinde yeni oturumda ya da `/reload` sonrası görünür (kaynak 10; bu makinede 2026-12-19'da oturum içinde de görüldü).

## Amaç

Ana kodlama ajanı (ZCode, Antigravity, OpenCode), kullanıcının makinesinde **kuruluysa** başka bir kodlama ajanının CLI'sini başsız (etkileşimsiz) ve **salt okunur** çalıştırır; yanıtı, süreyi, çalışma ağacının değişip değişmediğini ve zaman etiketli kaydı kanıt olarak alır: ikinci görüş, bağımsız inceleme, paralel iş.

## Kapsam

- **Opsiyoneldir, el kurulumu değildir.** Kendi kurulum promptu vardır; yapıştırılınca yalnız söylenen ajana eklenir. Global kurulum ve güncelleme bu dizine dokunmaz (`KURULUM.md` §0 madde 12).
- **Kurulu olan kullanılır.** Dört CLI aranır; kurulu olmayan kurulmaz, hesap açılmaz, oturum açılmaz. **Alt ajan tanımı yalnız kurulu CLI'ler için yazılır:** tek CLI kuruluysa doğrudan o; birden fazla kuruluysa hangileri için alt ajan kurulacağı kullanıcıya sorulur ve `--araclar` ile verilir; kurulu olmayan CLI seçilemez, tanımı yazılmaz.
- **Dışında:** sürülen CLI'lerin kurulumu ve hesap/yetişkilendirme yönetimi; kişisel tarayıcı; VS Code (Copilot).

## Nasıl çalışır

Tek dosya: `cli-alt-ajan.mjs` — yalnız Node çekirdek modülleri (bağımlılıksız); `~/.agents/agents-tr/` altına bayt kopya olarak kurulur ve oradan koşar.

| Komut | Ne yapar |
| --- | --- |
| `durum [--json]` | PATH'te kurulu CLI'leri, sürümlerini ve `--help` bayraklarını denetler; hiçbir şey kurmaz |
| `sor <arac> "<istek>" [--dizin <repo>] [--zaman-asimi <sn>] [--json]` | Aracı başsız ve salt okunur çalıştırır; yanıt, süre, ağaç denetimi, kayıt |
| `kur --ajan <zcode\|antigravity\|opencode>[,…] [--araclar <agy,opencode,qodercli,cline>] [--uygula] [--kok <dizin>]` | Betiği ve **yalnız kurulu** CLI'ler için ayrı adlı alt ajan tanımlarını + manifesti yazar; tek kurulu CLI otomatik, birden fazla kuruluysa seçim kullanıcıya sorulup `--araclar` ile verilir; bayraksız yalnız plan; eski tek tanımı ya da seçim dışı kalan tanımı (hash tutuyorsa) siler |
| `kaldir [--uygula]` | Manifeste göre kaldırır; kullanıcının değiştirdiği dosyaya dokunmaz |
| `kayit [--son <N>] [--json]` | Zaman etiketli koşu kayıtlarını listeler |

**Çıkış kodları:** `0` tamam · `2` kullanım hatası · `3` CLI kurulu değil · `4` koşu hatası (CLI hatası, zaman aşımı, ayrıştırılamayan çıktı) · `5` ikinci görüş sırasında çalışma ağacı değişti · `6` kayıt yazılamadı.

- **Duruş:** salt okunur. İstek sabit bir ön/son metinle sarılır ("hiçbir dosya oluşturma, değiştirme ya da silme; komut çalıştırma"); otomatik onay bayrakları (`--dangerously-skip-permissions`, `--auto`, `--auto-approve`, `--yolo`) hiçbir zaman iletilmez. Windows'ta `.cmd/.bat` npm kısayolu node hedefi varsa doğrudan Node betiği olarak koşulur; çözülemezse cmd.exe yolu kullanılır (satır sonu boşluğa çevrilir, `%` genişleyebilir).
- **Ağaç denetimi:** koşu öncesi/sonrası `git status --porcelain`, `git diff`, `git diff --cached` ve izlenmeyen dosya stat'ları özetlenir; bilinen yazmalar (agy için `.serena/`) dışındaki değişiklik çıkış 5'tir.
- **Kayıt:** `~/.agents/agents-tr/kayit/cli-alt-ajan/<YYYYMMDDHHMMSS>-<arac>.json` — istek, komut, süre, yanıt/hata, ağaç parmak izleri, ham çıktı kuyruğu (son 4000 karakter). Ev yolları `%USERPROFILE%` biçiminde maskelenir; yaygın sır kalıpları (GitHub/API belirteçleri, `Authorization`, `token=`/`parola=`/`password=` değerleri, URL kimlik bilgileri) kayıtta, sonuçta ve ham çıktı kuyruğunda `[MASKELI]` olur. Yine de kayda sır/kişisel veri yazılmaz; bu tür istemler `sor` ile sürülmez.
- **Alt ajan tanımı ve manifest:** her CLI için ayrı dosya: `~/.zcode/agents/<ad>.md` (ZCode; kullanıcı düzeyi), `~/.gemini/config/agents/<ad>.md` (Antigravity), `~/.config/opencode/agents/<ad>.md` (OpenCode); `<ad>` = `agy-alt-ajan`, `opencode-alt-ajan`, `qodercli-alt-ajan`, `cline-alt-ajan`. Manifest `~/.agents/agents-tr/cli-alt-ajan.json` (`dosyalar`: ajan, araç, hedef, sha256). ZCode tanımı ön yüzü: `name`, `description`; gövde sistem istemidir. Eski tek `cli-alt-ajan.md` adlandırılmış küme gelince (manifest hash'i tutuyorsa) `kur` tarafından silinir; kullanıcı değiştirdiyse bırakılır.
- **Alt ajan yetkileri:** alt ajan normal ajanın bütün araçları ve yetkileriyle çalışır (tanımda `tools` kısıtı yok; kural dosyası enjekte edilir, `injectAgentsMd` varsayılanı). Yapıları normal ajan gibi, kendi rol ve sınırlarında kullanır: doküman gerçeği (context7), kod aracı (Trail-Code), kapsam aracı (ripwire), dil sunucusu (serena), bağlam aracı (context-mode), tarayıcı CLI'ları (tarayici.mjs ab/cd), sadeleştirme ve güvenlik yapıları (ponytail, simplify-codebase, vibesec), beceri yapıları (superpowers), Windows'ta komut aracı (fastsh); aynı soruya ikinci aracı çağırmaz, listede olmayan ya da çalışmayanı düşüş ilkesiyle bildirir. Salt okunurluk yalnız `sor` ile sürülen CLI koşusuna aittir.

### Alt ajanlar (her CLI için ayrı ad)

| Alt ajan adı | CLI | Ek görev |
| --- | --- | --- |
| `agy-alt-ajan` | Antigravity CLI (`agy`) | `sor agy` ile salt okunur ikinci görüş; not: `--mode plan`, `.serena/` bilinen yazma |
| `opencode-alt-ajan` | OpenCode (`opencode`) | `sor opencode` ile ikinci görüş; not: `--agent explore` |
| `qodercli-alt-ajan` | Qoder CLI (`qodercli`) | `sor qodercli` ile ikinci görüş; not: düz metin yanıt |
| `cline-alt-ajan` | Cline CLI (`cline`) | `sor cline` ile ikinci görüş; not: plan modu (`-p`) |

Dördü de normal ajandır: aynı araçlar, aynı kural dosyası (araç sırası, düşüş ilkesi); CLI'si kurulu değilse söyleyip durur, kurmaz. Tanımlar bu makinede yalnız **kurulu ve seçilen** CLI'ler için yazılır (dördü birden değil).

## Kurulum promptu

Bir ajana yapıştırılacak metin (etkin ajanı kendisi seçer):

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

## Doğrulanmış gerçekler (2026-12-19/20; canlı ölçüm ve resmî doküman)

| CLI | Tür | Başsız çağrı | Salt okunur duruş | Zaman sınırı | Çıktı | Kaynak |
| --- | --- | --- | --- | --- | --- | --- |
| Antigravity CLI | `agy` (1.6.1) | `agy -p "<istek>"` | `--mode plan` | `--print-timeout <sn>s` | `--output-format json`: tek satır zarf (`status`, `response`, `error`, `duration_seconds`, `usage`) | 1, 2, 3 |
| OpenCode | `opencode` | `opencode run "<istek>"` | `--agent explore` (yerleşik salt okunur ajan; `plan` `bash`'ı kısıtlamaz) | araç zaman aşımı | `--format json` (ham olaylar; şema belgede yok) | 4, 5, 6 |
| Qoder CLI | `qodercli` (npm 1.2.1) | `qodercli -p "<istek>"` | `doğrulanmalı` | araç zaman aşımı | düz metin (`doğrulanmalı`) | 7 |
| Cline CLI | `cline` | `cline "<istek>" --json` | `-p` (plan modu; varsayılan yolo) | `-t <sn>` | `--json`: NDJSON, `run_result.text` | 8, 9 |

**Ölçülen ayrıntılar (agy 1.6.1, bu makine):**
- `--mode plan` ile `--disable-slash-commands` birlikte verilmez: stderr "`--mode plan` etkisiz" uyarır; yalnız `--mode plan` verilir.
- `agy --help` kullanım metnini **stderr'e** yazar; `durum` stdout boş ve çıkış 0 ise stderr'i okur.
- Başsız koşu TTY olmadan güven istemine takılmadı (boş dizin 9 sn; iki dosyalı sıfır git reposu 19 sn); zarf tek satır; stderr boş.
- Kullanıcının global yapılandırmasında Serena etkinse `agy` çalışma dizinine `.serena/` yazar (`project.yml`, `.gitignore`); bilinen yazma sayılır, ağaç değişimi sayılmaz.
- Başsız `agy` çalışma dizini dışındaki dosya okumasını otomatik reddeder: zarf `status: SUCCESS`, boş `response`, `denied_actions: [read_file]` döner; stderr nedeni yazar. `sor` bunu `başsız agy izin reddi (read_file)...` Türkçe hatası ve çıkış 4 ile raporlar; istek çalışma dizini içindeki dosyalarla sınırlanır.
- Koşu başına giriş belirteci ~24–26 bin; yanıtlar `file:///` bağlantıları ve ev yolu içerebilir (kayıt ve çıktı maskelenir).
- ZCode alt ajan tanımı: kullanıcı düzeyi `~/.zcode/agents/<ad>.md`, ön yüz `name` + `description` (ad 3–50 karakter, harf/rakam/tire); gövde sistem istemidir; resmî doküman yeni oturumda ya da `/reload` ile etkinleştiğini söyler (kaynak 10); 2026-12-19'da tek tanım yazıldıktan sonra oturum içinde görüldü (ölçüm). 2026-12-20'den itibaren tanımlar her CLI için ayrı adda: `agy-alt-ajan`, `opencode-alt-ajan`, `qodercli-alt-ajan`, `cline-alt-ajan` (dördü de ZCode ad kuralına uyar).

**Dikkat edilecekler (dokümandan):**
- Antigravity CLI'de başsız modda onay alınamayan araç eylemi **soft-denied** olur: koşu devam eder, çıkış 0 olabilir; başarı `status` alanından okunur (kaynak 1).
- Cline'da `-p` plan modudur (yazdırma bayrağı değil); Antigravity ve Qoder'de `-p` başsız istek demektir.
- Üçüncü taraf kaynaklarda `agy -p`'nin TTY olmayan ortamda kilitlenebileceği bildiriliyor; bu makinede 2026-12-19/20 koşularında kilitlenme görülmedi (TTY'siz 18,1–106,8 sn); üçüncü taraf raporu `doğrulanmalı`.
- Antigravity ve OpenCode tanımları resmî belgeye göre yazıldı; bu makinede o istemcilerle canlı denenmedi (`doğrulanmalı`).

## Bu makinede durum (2026-12-20)

- **Kurulu:** `%USERPROFILE%\.agents\agents-tr\cli-alt-ajan.mjs` (bayt kopya; repo dosyasıyla aynı hash), `%USERPROFILE%\.zcode\agents\` altında **yalnız `agy-alt-ajan.md`**; manifest `zcode:agy`. `durum`: `agy 1.6.1 — bayraklar tamam`; `opencode`, `qodercli`, `cline` bu makinede kurulu değil. Eski tek `cli-alt-ajan.md` etkin değil ve kaldırılmıştır.
- **Canlı `sor agy`** (2026-12-20, bu repo üzerinde salt okunur): 106,8 sn, çıkış 0, `status: SUCCESS`, ağaç değişmedi; repoyu özetledi. Dosya okuma denemesi (`docs/arac-yapilari-kullanim-tablosu.md` başlığı): 19,7 sn, çıkış 0, ağaç değişmedi, yanıt başlığı döndürdü. 2026-12-19'daki ilk ölçüm (sıfır deneme reposu, iki dosya) 18,1 sn, çıkış 0, `status: SUCCESS`, ağaç değişmedi idi. Çalışma dizini dışındaki paket yollarını isteyen denetim isteği başsızda reddedildi (`denied_actions: read_file`, `SUCCESS`, boş yanıt); `sor` bu durumu Türkçe hata ve çıkış 4 ile raporlar.
- **ZCode alt ajanları:** tanım yeni oturumda ya da `/reload` sonrası görünür; bu makinede kurulu tek CLI `agy` olduğu için yalnız `agy-alt-ajan` tanımı vardır.

## Güvenlik

- İndirilen betik icra edilmez: etiketli klon → bayt kopya → `~/.agents/agents-tr/` altından koşu; `kur` planı gösterir, `--uygula` olmadan yazmaz; var olan farklı dosya yedek kopyası açılmadan yerinde güncellenir; eski `.eski-*` kalıntıları plana eklenip silinir, kalıcı atık bırakılmaz.
- `kaldir` yalnız manifestteki hash'i tutan dosyayı siler; kullanıcının değiştirdiği dosya bırakılır ve manifest korunur.
- CLI ayarlarına/izin dosyalarına yazılmaz; otomatik onay bayrağı iletilmez; hesap ve oturumlar kullanıcıya aittir.
- Sürülen CLI'lerin veri paylaşımı kendi ayarlarına bağlıdır (ör. Antigravity'de etkileşim verisi paylaşımı ayarlardan kapatılabilir).

## Kaynaklar

Resmî doküman bağlantıları [15-dokumantasyon §1 ve §4](../15-dokumantasyon/README.md) içindedir. Tablodaki numaralar şu kaynakları gösterir: 1 Antigravity CLI başsız mod · 2 Antigravity CLI başvuru · 3 Antigravity CLI reposu · 4 OpenCode CLI · 5 OpenCode CLI v1 başvuru · 6 OpenCode ajanları · 7 Qoder CLI npm kaydı · 8 Cline CLI genel bakış · 9 Cline CLI başvuru · 10 ZCode alt ajanları.
