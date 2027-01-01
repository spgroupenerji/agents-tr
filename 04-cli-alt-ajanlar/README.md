---
description: "CLI ikinci görüşü: makinede kurulu kodlama ajanı CLI'lerini (agy, opencode, qodercli, cline) başsız ve salt okunur çalıştıran tek dosya araç (durum, sor, kur, kaldir, kayit) ve her CLI için ayrı adlı ikinci görüş becerisi (~/.agents/skills/<ad>/SKILL.md: agy-ikinci-gorus, opencode-ikinci-gorus, qodercli-ikinci-gorus, cline-ikinci-gorus; host alt ajanı açmaz, CLI kendi kotasıyla koşar). Opsiyonel paket; kendi kurulum promptuyla eklenir."
version: "v202701010308"
---

# 04. CLI İkinci Görüşü (Alt Ajanlar)

> **Durum (2027-01-01):** mekanizma beceri tabanlıdır; **her CLI için ayrı adlı bir ikinci görüş becerisi** yazılır: `agy-ikinci-gorus`, `opencode-ikinci-gorus`, `qodercli-ikinci-gorus`, `cline-ikinci-gorus` (`~/.agents/skills/<ad>/SKILL.md`). Bu makinede `agy` 1.6.7, `opencode` v2.7.0 ve `qodercli` 1.2.6 kurulu (3/4; `cline` yok); seçilen CLI'ler `agy` ve `opencode` — `agy-ikinci-gorus` ve `opencode-ikinci-gorus` kuruldu, `qodercli` için beceri seçilmedi. **Beceri yalnız kurulu ve seçilen CLI için yazılır**; eski host alt ajan tanımları (`~/.zcode/agents/agy-alt-ajan.md` vb.) kaldırıldı, kurulum manifestteki hash'i tutan eski tanımı siler.

> **Kök neden (2027-01-01) — host alt ajanı neden kaldırıldı:** `sess_63d89484-6545-46e4-b2a1-869fe182a687` oturumunda `agy-alt-ajan` profiliyle açılan iki alt ajan `Insufficient Start Plan balance` ile düştü. ZCode metadata/log kaydı bu alt ajanların `account:zai-start-plan` / `GLM-5.4` üzerinde koştuğunu (95 tamamlanan alt ajan turu; `agy` CLI çağrısı yok — en son `sor agy` kaydı 2026-12-31 18:25) gösterdi. ZCode alt ajanı modeli "Inherit" ile ana oturumun modelini izler ve ZCode model sağlayıcılarını kullanır; `agy` bunlardan biri değildir. Yani host alt ajanı adı ne olursa olsun host model kotasını harcar; ZCode bakiyesi bitince düşer, `agy` CLI ise kendi kotasıyla koşar. Bu yüzden host alt ajan tanımı yerine ana ajanın doğrudan çalıştırdığı `sor` komutunu anlatan beceri kurulur; **bu iş için host alt ajanı açılmaz.**

## Amaç

Ana kodlama ajanı (ZCode, Antigravity, OpenCode), kullanıcının makinesinde **kuruluysa** başka bir kodlama ajanının CLI'sini başsız (etkileşimsiz) ve **salt okunur** çalıştırır; yanıtı, süreyi, çalışma ağacının değişip değişmediğini ve zaman etiketli kaydı kanıt olarak alır: ikinci görüş, bağımsız inceleme. Koşu ana ajanın kendi komutudur; host alt ajanı açılmaz.

## Kapsam

- **Opsiyoneldir, el kurulumu değildir.** Kendi kurulum promptu vardır; yapıştırılınca yalnız söylenen ajana eklenir. Global kurulum ve güncelleme bu dizine dokunmaz (`KURULUM.md` §0 madde 12).
- **Kurulu olan kullanılır.** Dört CLI aranır; kurulu olmayan kurulmaz, hesap açılmaz, oturum açılmaz. **İkinci görüş becerisi yalnız kurulu CLI'ler için yazılır:** tek CLI kuruluysa doğrudan o; birden fazla kuruluysa hangileri için beceri kurulacağı kullanıcıya sorulur ve `--araclar` ile verilir; kurulu olmayan CLI seçilemez, becerisi yazılmaz.
- **Dışında:** sürülen CLI'lerin kurulumu ve hesap/yetişkilendirme yönetimi; kişisel tarayıcı; VS Code (Copilot).

## Nasıl çalışır

Tek dosya: `cli-alt-ajan.mjs` — yalnız Node çekirdek modülleri (bağımlılıksız); `~/.agents/agents-tr/` altına bayt kopya olarak kurulur ve oradan koşar.

| Komut | Ne yapar |
| --- | --- |
| `durum [--json]` | PATH'te kurulu CLI'leri, sürümlerini ve `--help` bayraklarını denetler; hiçbir şey kurmaz |
| `sor <arac> "<istek>" [--dizin <repo>] [--zaman-asimi <sn>] [--json]` | Aracı başsız ve salt okunur çalıştırır; yanıt, süre, ağaç denetimi, kayıt |
| `kur [--araclar <agy,opencode,qodercli,cline>] [--uygula] [--kok <dizin>] [--json]` | Betiği ve **yalnız kurulu** CLI'ler için ikinci görüş becerilerini (`~/.agents/skills/<ad>/SKILL.md`) + manifesti yazar; tek kurulu CLI otomatik, birden fazla kuruluysa seçim kullanıcıya sorulup `--araclar` ile verilir; bayraksız yalnız plan; eski host alt ajan tanımlarını ve seçim dışı kalan becerileri (hash tutuyorsa) siler |
| `kaldir [--uygula]` | Manifeste göre kaldırır; kullanıcının değiştirdiği dosyaya dokunmaz |
| `kayit [--son <N>] [--json]` | Zaman etiketli koşu kayıtlarını listeler |

**Çıkış kodları:** `0` tamam · `2` kullanım hatası · `3` CLI kurulu değil · `4` koşu hatası (CLI hatası, zaman aşımı, ayrıştırılamayan çıktı) · `5` ikinci görüş sırasında çalışma ağacı değişti · `6` kayıt yazılamadı.

- **Duruş:** salt okunur. İstek sabit bir ön/son metinle sarılır ("hiçbir dosya oluşturma, değiştirme ya da silme; komut çalıştırma"); otomatik onay bayrakları (`--dangerously-skip-permissions`, `--auto`, `--auto-approve`, `--yolo`) hiçbir zaman iletilmez. Windows'ta `.cmd/.bat` npm kısayolu node hedefi varsa doğrudan Node betiği olarak koşulur; çözülemezse cmd.exe yolu kullanılır (satır sonu boşluğa çevrilir, `%` genişleyebilir).
- **Ağaç denetimi:** koşu öncesi/sonrası `git status --porcelain`, `git diff`, `git diff --cached` ve izlenmeyen dosya stat'ları özetlenir; bilinen yazmalar (agy için `.serena/`) dışındaki değişiklik çıkış 5'tir.
- **Kayıt:** `~/.agents/agents-tr/kayit/cli-alt-ajan/<YYYYMMDDHHMMSS>-<arac>.json` — istek, komut, süre, yanıt/hata, ağaç parmak izleri, ham çıktı kuyruğu (son 4000 karakter). Ev yolları `%USERPROFILE%` biçiminde maskelenir; yaygın sır kalıpları (GitHub/API belirteçleri, `Authorization`, `token=`/`parola=`/`password=` değerleri, URL kimlik bilgileri) kayıtta, sonuçta ve ham çıktı kuyruğunda `[MASKELI]` olur. Yine de kayda sır/kişisel veri yazılmaz; bu tür istemler `sor` ile sürülmez.
- **Beceri ve manifest:** her CLI için ayrı dosya: `~/.agents/skills/<ad>/SKILL.md`; `<ad>` = `agy-ikinci-gorus`, `opencode-ikinci-gorus`, `qodercli-ikinci-gorus`, `cline-ikinci-gorus`. Manifest `~/.agents/agents-tr/cli-alt-ajan.json` (`dosyalar`: araç, hedef, sha256). Beceri ön yüzü `name`, `description`; gövde ana ajana `sor` komutunu doğrudan çalıştırmayı, host alt ajanı açmamayı söyler. Eski host alt ajan tanımları (`agy-alt-ajan.md` vb.) manifest hash'i tutuyorsa `kur` tarafından silinir; kullanıcı değiştirdiyse bırakılır; seçim dışı kalan beceri ve boş beceri dizini kaldırılır.
- **Ana ajan kullanımı:** `sor` ana ajanın kendi Bash komutudur; host alt ajanı açılmaz. Salt okunurluk yalnız `sor` ile sürülen CLI koşusuna aittir; koşuyu süren CLI kendi hesap/kota ve yetkileriyle çalışır, host model kotası harcanmaz.

### İkinci görüş becerileri (her CLI için ayrı ad)

| Beceri adı | CLI | Görev |
| --- | --- | --- |
| `agy-ikinci-gorus` | Antigravity CLI (`agy`) | `sor agy` ile salt okunur ikinci görüş; not: `--mode plan`, `.serena/` bilinen yazma |
| `opencode-ikinci-gorus` | OpenCode (`opencode`) | `sor opencode` ile ikinci görüş; not: `--agent explore` |
| `qodercli-ikinci-gorus` | Qoder CLI (`qodercli`) | `sor qodercli` ile ikinci görüş; not: düz metin yanıt |
| `cline-ikinci-gorus` | Cline CLI (`cline`) | `sor cline` ile ikinci görüş; not: plan modu (`-p`) |

Dördü de ana ajanın doğrudan çalıştırdığı CLI komutunu anlatan beceridir; host alt ajanı değildir. CLI'si kurulu değilse söyleyip durur, kurmaz. Beceriler bu makinede yalnız **kurulu ve seçilen** CLI'ler için yazılır (dördü birden değil).

## Kurulum promptu

Bir ajana yapıştırılacak metin (etkin ajanı kendisi seçer):

```text
Bu repodaki 04-cli-alt-ajanlar opsiyonel paketini yalnız bu makinede etkin ajana ekle: https://github.com/spgroupenerji/agents-tr
1) En yeni vYYYYMMDDHHMM etiketini etiketli sığ klonla (klon içindeki betiği çalıştırma; yalnız oku).
2) 04-cli-alt-ajanlar/cli-alt-ajan.mjs dosyasını ~/.agents/agents-tr/ altına bayt kopyala.
3) `node ~/.agents/agents-tr/cli-alt-ajan.mjs durum` ile kurulu CLI'leri listele; kurulu olmayanı kurma, oturum açma.
4) Kurulu CLI'lerden hangileri için ikinci görüş becerisi kurulacağını bana sor (tek kuruluysa doğrudan o); seçimimi `--araclar <agy,opencode,qodercli,cline>` ile ver; `node ~/.agents/agents-tr/cli-alt-ajan.mjs kur --araclar <seçim>` planını göster; onayımı al; `--uygula` ile uygula (yalnız kurulu CLI'ler).
5) En az bir CLI kuruluysa `sor <secili-cli> "Bu repoyu üç cümleyle özetle; dosya değiştirme" --dizin <proje>` ile salt okunur bir deneme koş; ağaç değişmemeli.
6) Raporu Türkçe ver: kurulu CLI ve sürümler, yazılan dosyalar, silinen eski alt ajan tanımları, deneme sonucu, kayıt yolu. Beceriler (agy-ikinci-gorus, opencode-ikinci-gorus, qodercli-ikinci-gorus, cline-ikinci-gorus) yeni oturumda ya da /reload sonrası görünür; host alt ajanı açılmaz, `sor` doğrudan çalışır.
Sınırlar: Kurulu olmayan CLI için beceri yazma, CLI kurma; host alt ajan tanımı yazma; CLI ayarlarına yazma; otomatik onay bayrağı kullanma; onaysız dosya yazma; indirdiğin betiği klon içinden çalıştırma.
```

## Doğrulanmış gerçekler (2026-12-19/20 ve 2027-01-01; canlı ölçüm ve resmî doküman)

| CLI | Tür | Başsız çağrı | Salt okunur duruş | Zaman sınırı | Çıktı | Kaynak |
| --- | --- | --- | --- | --- | --- | --- |
| Antigravity CLI | `agy` (1.6.1) | `agy -p "<istek>"` | `--mode plan` | `--print-timeout <sn>s` | `--output-format json`: tek satır zarf (`status`, `response`, `error`, `duration_seconds`, `usage`) | 1, 2, 3 |
| OpenCode | `opencode` (v2.7.0) | `opencode run "<istek>" --format json --agent explore` | `--agent explore` (yerleşik salt okunur ajan; `plan` `bash`'ı kısıtlamaz) | araç zaman aşımı | `--format json`: satır satır olay; son `text` olayının `part.text` alanı (2027-01-01 canlı) | 4, 5, 6 |
| Qoder CLI | `qodercli` (npm 1.2.1) | `qodercli -p "<istek>"` | `doğrulanmalı` | araç zaman aşımı | düz metin (`doğrulanmalı`) | 7 |
| Cline CLI | `cline` | `cline "<istek>" --json` | `-p` (plan modu; varsayılan yolo) | `-t <sn>` | `--json`: NDJSON, `run_result.text` | 8, 9 |

**Ölçülen ayrıntılar (agy 1.6.1, bu makine):**
- `--mode plan` ile `--disable-slash-commands` birlikte verilmez: stderr "`--mode plan` etkisiz" uyarır; yalnız `--mode plan` verilir.
- `agy --help` kullanım metnini **stderr'e** yazar; `durum` stdout boş ve çıkış 0 ise stderr'i okur.
- Başsız koşu TTY olmadan güven istemine takılmadı (boş dizin 9 sn; iki dosyalı sıfır git reposu 19 sn); zarf tek satır; stderr boş.
- Kullanıcının global yapılandırmasında Serena etkinse `agy` çalışma dizinine `.serena/` yazar (`project.yml`, `.gitignore`); bilinen yazma sayılır, ağaç değişimi sayılmaz.
- Başsız `agy` çalışma dizini dışındaki dosya okumasını otomatik reddeder: zarf `status: SUCCESS`, boş `response`, `denied_actions: [read_file]` döner; stderr nedeni yazar. `sor` bunu `başsız agy izin reddi (read_file)...` Türkçe hatası ve çıkış 4 ile raporlar; istek çalışma dizini içindeki dosyalarla sınırlanır.
- Koşu başına giriş belirteci ~24–26 bin; yanıtlar `file:///` bağlantıları ve ev yolu içerebilir (kayıt ve çıktı maskelenir).
- OpenCode v2.7.0 (2027-01-01, bu makine): `opencode run --help` bayrakları `--agent`, `--format` (default|json), `--model`, `--session`, `--file`; `--dir` yoktur, çalışma dizini `run` sürecinin cwd'sidir. `run "<istek>" --format json --agent explore` başsız koşar; çıktı satır satır JSON olup yanıt `type: text` olayının `part.text` alanındadır. Koşu çalışma dizinine `.serena/` yazar (bilinen yazma, ağaç değişimi sayılmaz). `durum` bayrak denetimini `run --help` üzerinden yapar.
- ZCode alt ajan tanımı: kullanıcı düzeyi `~/.zcode/agents/<ad>.md`, ön yüz `name` + `description` (+ isteğe bağlı `model`, `thoughtLevel`, `tools`); model varsayılanı "Inherit" ana oturumun güncel modelini izler; ZCode alt ajanı ZCode model sağlayıcılarından birini kullanır (kaynak 10). 2027-01-01 kök neden: `sess_63d89484-6545-46e4-b2a1-869fe182a687` oturumunda `agy-alt-ajan` profilindeki iki alt ajan ZCode `account:zai-start-plan`/`GLM-5.4` üzerinde koştu ve `Insufficient Start Plan balance` ile düştü; oturumda `agy` CLI hiç çağrılmadı (koşu kaydı yok). Bu yüzden host alt ajan tanımları kaldırıldı; ikinci görüş bir beceridir ve `sor` doğrudan ana ajan tarafından çağrılır.

**Dikkat edilecekler (dokümandan):**
- Antigravity CLI'de başsız modda onay alınamayan araç eylemi **soft-denied** olur: koşu devam eder, çıkış 0 olabilir; başarı `status` alanından okunur (kaynak 1).
- Cline'da `-p` plan modudur (yazdırma bayrağı değil); Antigravity ve Qoder'de `-p` başsız istek demektir.
- Üçüncü taraf kaynaklarda `agy -p`'nin TTY olmayan ortamda kilitlenebileceği bildiriliyor; bu makinede 2026-12-19/20 koşularında kilitlenme görülmedi (TTY'siz 18,1–106,8 sn); üçüncü taraf raporu `doğrulanmalı`.
- Antigravity CLI bayrakları resmî belgeye göre yazıldı; bu makinede Antigravity istemcisiyle canlı denenmedi (`doğrulanmalı`). OpenCode CLI v2.7.0 2027-01-01'de canlı doğrulandı (başsız `sor opencode`).

## Bu makinede durum (2027-01-01)

- **Kurulu:** `%USERPROFILE%\.agents\agents-tr\cli-alt-ajan.mjs` (bayt kopya; repo dosyasıyla aynı hash), `%USERPROFILE%\.agents\skills\agy-ikinci-gorus\SKILL.md` ve `%USERPROFILE%\.agents\skills\opencode-ikinci-gorus\SKILL.md`; manifest `dosyalar`: `agy`, `opencode`; eski `%USERPROFILE%\.zcode\agents\agy-alt-ajan.md` silinmiştir. `durum`: `agy 1.6.7 — bayraklar tamam`, `opencode v2.7.0 — bayraklar tamam`, `qodercli 1.2.6 — bayraklar tamam`; `cline` bu makinede kurulu değil (`Kurulu CLI: 3/4`). `kur --araclar agy,opencode` ikinci çalıştırmada tüm kalemler `ayni`.
- **Canlı `sor agy`** (2026-12-20, bu repo üzerinde salt okunur): 106,8 sn, çıkış 0, `status: SUCCESS`, ağaç değişmedi; repoyu özetledi. Dosya okuma denemesi (`docs/arac-yapilari-kullanim-tablosu.md` başlığı): 19,7 sn, çıkış 0, ağaç değişmedi, yanıt başlığı döndürdü. 2026-12-19'daki ilk ölçüm (sıfır deneme reposu, iki dosya) 18,1 sn, çıkış 0, `status: SUCCESS`, ağaç değişmedi idi. Çalışma dizini dışındaki paket yollarını isteyen denetim isteği başsızda reddedildi (`denied_actions: read_file`, `SUCCESS`, boş yanıt); `sor` bu durumu Türkçe hata ve çıkış 4 ile raporlar.
- **Canlı `sor agy` (2027-01-01, yeni betikle):** geçici git deposunda 15,5 sn, çıkış 0, `status: SUCCESS`, ağaç değişmedi; `README.md` dosyasını tek cümleyle özetledi (bilinen `.serena/` yazması not düşüldü). Koşu doğrudan `agy` sürecinde, ZCode model kotası harcanmadan yapıldı.
- **Canlı `sor opencode` (2027-01-01, v2.7.0):** geçici git deposunda 18,1 sn, çıkış 0, ağaç değişmedi; `README.md` dosyasını tek cümleyle özetledi (bilinen `.serena/` yazması not düşüldü). Koşu doğrudan `opencode` sürecinde, ZCode model kotası harcanmadan yapıldı.
- **ZCode becerileri:** beceri dosyaları yeni oturumda ya da `/reload` sonrası beceri listesinde görünür; bu makinede `agy-ikinci-gorus` ve `opencode-ikinci-gorus` kuruludur. Host alt ajanı tanımı yoktur; `sor` doğrudan çalışır.

## Güvenlik

- İndirilen betik icra edilmez: etiketli klon → bayt kopya → `~/.agents/agents-tr/` altından koşu; `kur` planı gösterir, `--uygula` olmadan yazmaz; var olan farklı dosya yedek kopyası açılmadan yerinde güncellenir; eski `.eski-*` kalıntıları plana eklenip silinir, kalıcı atık bırakılmaz.
- `kaldir` yalnız manifestteki hash'i tutan dosyayı siler; kullanıcının değiştirdiği dosya bırakılır ve manifest korunur.
- CLI ayarlarına/izin dosyalarına yazılmaz; otomatik onay bayrağı iletilmez; hesap ve oturumlar kullanıcıya aittir.
- Sürülen CLI'lerin veri paylaşımı kendi ayarlarına bağlıdır (ör. Antigravity'de etkileşim verisi paylaşımı ayarlardan kapatılabilir).

## Kaynaklar

Resmî doküman bağlantıları [15-dokumantasyon §1 ve §4](../15-dokumantasyon/README.md) içindedir. Tablodaki numaralar şu kaynakları gösterir: 1 Antigravity CLI başsız mod · 2 Antigravity CLI başvuru · 3 Antigravity CLI reposu · 4 OpenCode CLI · 5 OpenCode CLI v1 başvuru · 6 OpenCode ajanları · 7 Qoder CLI npm kaydı · 8 Cline CLI genel bakış · 9 Cline CLI başvuru · 10 ZCode alt ajanları.
