---
description: "CLI ikinci görüşü: makinede kurulu kodlama ajanı CLI'lerini (agy, opencode, qodercli, cline) başsız ve salt okunur çalıştıran giriş aracı (durum, sor, kur, kaldir, kayit); her CLI için ayrı adaptör (cli-alt-ajan/<arac>.mjs) ve belge (<arac>.md); kurulum yalnız kurulu ve seçilen CLI'ler için ikinci görüş becerisi (~/.agents/skills/<ad>/SKILL.md) yazar, host alt ajanı açmaz. Opsiyonel paket; kendi kurulum promptuyla eklenir."
version: "v202701010433"
---

# 04. CLI İkinci Görüşü (Alt Ajanlar)

> **Durum (2027-01-01):** mekanizma beceri tabanlıdır; her CLI'nin kendi adaptörü ve belgesi vardır: [agy.md](agy.md) · [opencode.md](opencode.md) · [qodercli.md](qodercli.md) · [cline.md](cline.md). Kurulumda **seçilen her CLI'nin** belgesini oku (çoklu seçimde ilgili `<arac>.md` dosyaları); ortak kurallar bu dosyadadır. Bu makinedeki kurulu CLI'ler ve doğrulanmış durumlar kendi belgelerindedir.

> **Kök neden (2027-01-01) — host alt ajanı neden kaldırıldı:** `sess_63d89484-6545-46e4-b2a1-869fe182a687` oturumunda `agy-alt-ajan` profiliyle açılan iki alt ajan `Insufficient Start Plan balance` ile düştü. ZCode metadata/log kaydı bu alt ajanların `account:zai-start-plan` / `GLM-5.4` üzerinde koştuğunu (95 tamamlanan alt ajan turu; `agy` CLI çağrısı yok — en son `sor agy` kaydı 2026-12-31 18:25) gösterdi. ZCode alt ajanı modeli "Inherit" ile ana oturumun modelini izler ve ZCode model sağlayıcılarını kullanır; `agy` bunlardan biri değildir. Yani host alt ajanı adı ne olursa olsun host model kotasını harcar; ZCode bakiyesi bitince düşer, `agy` CLI ise kendi kotasıyla koşar. Bu yüzden host alt ajan tanımı yerine ana ajanın doğrudan çalıştırdığı `sor` komutunu anlatan beceri kurulur; **bu iş için host alt ajanı açılmaz.**

## Amaç

Ana kodlama ajanı (ZCode, Antigravity, OpenCode), kullanıcının makinesinde **kuruluysa** başka bir kodlama ajanının CLI'sini başsız (etkileşimsiz) ve **salt okunur** çalıştırır; yanıtı, süreyi, çalışma ağacının değişip değişmediğini ve zaman etiketli kaydı kanıt olarak alır: ikinci görüş, bağımsız inceleme. Koşu ana ajanın kendi komutudur; host alt ajanı açılmaz.

## Kapsam

- **Opsiyoneldir, el kurulumu değildir.** Kendi kurulum promptu vardır; yapıştırılınca yalnız söylenen ajana eklenir. Global kurulum ve güncelleme bu dizine dokunmaz (`KURULUM.md` §0 madde 12).
- **Kurulu olan kullanılır.** Dört CLI aranır; kurulu olmayan kurulmaz, hesap açılmaz, oturum açılmaz. **İkinci görüş becerisi yalnız kurulu CLI'ler için yazılır:** tek CLI kuruluysa doğrudan o; birden fazla kuruluysa hangileri için beceri kurulacağı kullanıcıya sorulur ve `--araclar` ile verilir; kurulu olmayan CLI seçilemez, becerisi yazılmaz.
- **Dışında:** sürülen CLI'lerin kurulumu ve hesap/yetkilendirme yönetimi; kişisel tarayıcı; VS Code (Copilot).

## Nasıl çalışır

Giriş `cli-alt-ajan.mjs` (komut yüzeyi ve ortak çekirdek) + [cli-alt-ajan/](cli-alt-ajan/) altındaki CLI adaptörleri ve `ortak.mjs`; yalnız Node çekirdek modülleri (bağımlılıksız). `cli-alt-ajan.mjs`, `~/.agents/agents-tr/cli-alt-ajan.mjs` altına; adaptörler `~/.agents/agents-tr/cli-alt-ajan/*.mjs` altına bayt kopya olarak kurulur.

| CLI | Belge | Adaptör | Beceri |
| --- | --- | --- | --- |
| agy | [agy.md](agy.md) | [cli-alt-ajan/agy.mjs](cli-alt-ajan/agy.mjs) | `agy-ikinci-gorus` |
| opencode | [opencode.md](opencode.md) | [cli-alt-ajan/opencode.mjs](cli-alt-ajan/opencode.mjs) | `opencode-ikinci-gorus` |
| qodercli | [qodercli.md](qodercli.md) | [cli-alt-ajan/qodercli.mjs](cli-alt-ajan/qodercli.mjs) | `qodercli-ikinci-gorus` |
| cline | [cline.md](cline.md) | [cli-alt-ajan/cline.mjs](cli-alt-ajan/cline.mjs) | `cline-ikinci-gorus` |

| Komut | Ne yapar |
| --- | --- |
| `durum [--json]` | PATH'te kurulu CLI'leri, sürümlerini ve CLI'ye özgü yardım bayraklarını denetler; hiçbir şey kurmaz |
| `sor <arac> "<istek>" [--dizin <repo>] [--zaman-asimi <sn>] [--json]` | Aracı başsız ve salt okunur çalıştırır; yanıt, süre, ağaç denetimi, kayıt |
| `kur [--araclar <agy,opencode,qodercli,cline>] [--plan/--uygula] [--kok <dizin>] [--json]` | Betiği, adaptör modüllerini ve **yalnız kurulu** CLI'ler için ikinci görüş becerilerini (`~/.agents/skills/<ad>/SKILL.md`) + manifesti yazar; tek kurulu CLI otomatik, birden fazla kuruluysa seçim kullanıcıya sorulup `--araclar` ile verilir; hiç CLI kurulu değilse beceri yazılmaz, betik/modül/manifest planlanır; `--araclar` toplu seçimdir, seçim dışı kalan beceriler hash tutuyorsa silinir; bayraksız/`--plan` yalnız plan; eski host alt ajan tanımlarını ve kendi `.eski-*` kalıntılarını kapsam/hash denetimiyle siler |
| `kaldir [--plan/--uygula] [--kok <dizin>] [--json]` | Manifeste göre kaldırır; kullanıcının değiştirdiği dosyaya ve kapsam dışı hedefe dokunmaz; bayraksız/`--plan` yalnız plan |
| `kayit [--son <N>] [--json]` | Zaman etiketli koşu kayıtlarını listeler |

**Çıkış kodları:** `0` tamam · `2` kullanım hatası · `3` CLI kurulu değil · `4` koşu hatası (CLI hatası, zaman aşımı, ayrıştırılamayan çıktı) · `5` ikinci görüş sırasında çalışma ağacı değişti · `6` kayıt yazılamadı.

- **Duruş:** salt okunur. İstek sabit bir ön/son metinle sarılır ("hiçbir dosya oluşturma, değiştirme ya da silme; komut çalıştırma"); otomatik onay bayrakları (`--dangerously-skip-permissions`, `--auto`, `--auto-approve`, `--yolo`) hiçbir zaman iletilmez. Windows'ta `.cmd/.bat` kısayolu Node betiği ya da yerel `.exe` hedefi çözülürse hedef doğrudan (cmd.exe olmadan) koşulur; hedefi çözülemeyen kısayol yalnız güvenli argümanlarda (satır sonu ve `%` içermeyen) `cmd.exe` ile çalışır; `sor` isteği bu koşulu taşımadığından bu durumda açık hata verilir (sessiz bozulma ya da `%` genişlemesi yok).
- **Ağaç denetimi:** koşu öncesi/sonrası `git status --porcelain`, `git diff`, `git diff --cached`, izlenmeyen ve ignored dosya stat'ları özetlenir; alt dizin `--dizin` repo köküne göre izlenir, bağışlanan `.serena/` çalışma dizinine göre eşlenir; git içi izleme hatası çıkış 4'tür. CLI'nin belgesinde yazılı bilinen yazmalar dışındaki değişiklik çıkış 5'tir.
- **Kayıt:** `~/.agents/agents-tr/kayit/cli-alt-ajan/<YYYYMMDDHHMMSS>-<arac>.json` — istek, komut, süre, yanıt/hata, ağaç parmak izleri, ham çıktı kuyruğu (son 4000 karakter; aynı saniyede çakışmada `-2`, `-3`). Ev yolları `%USERPROFILE%`, `%LOCALAPPDATA%`, `%APPDATA%`, `%HOME%` biçiminde maskelenir; yaygın sır kalıpları (GitHub/API belirteçleri, JWT, Bearer/Basic, `Authorization`, `token`/`secret`/`password`/`parola`/`api_key`/`private_key`/`access_key` değerleri, URL kimlik bilgileri) kayıtta, sonuçta ve ham çıktı kuyruğunda `[MASKELI]` olur. Yine de kayda sır/kişisel veri yazılmaz; bu tür istemler `sor` ile sürülmez.
- **Beceri ve manifest:** her CLI için ayrı dosya: `~/.agents/skills/<ad>/SKILL.md`; `<ad>` = `agy-ikinci-gorus`, `opencode-ikinci-gorus`, `qodercli-ikinci-gorus`, `cline-ikinci-gorus`. Manifest `~/.agents/agents-tr/cli-alt-ajan.json` (`betik`, `moduller`, `dosyalar`: araç, hedef, sha256; kullanıcının değiştirdiği seçim dışı dosya varsa `korunanlar`). Beceri ön yüzü `name`, `description`; gövde ana ajana `sor` komutunu doğrudan çalıştırmayı, host alt ajanı açmamayı söyler. Eski host alt ajan tanımları (`agy-alt-ajan.md` vb.) manifest hash'i tutuyorsa `kur` tarafından silinir; kullanıcı değiştirdiyse bırakılır; seçim dışı kalan beceri ve boş beceri/modül alt dizini kaldırılır (paylaşılan üst dizinler silinmez).
- **Ana ajan kullanımı:** `sor` ana ajanın kendi Bash komutudur; host alt ajanı açılmaz. Salt okunurluk yalnız `sor` ile sürülen CLI koşusuna aittir; koşuyu süren CLI kendi hesap/kota ve yetkileriyle çalışır, host model kotası harcanmaz.

## Kurulum promptu

Bir ajana yapıştırılacak metin (etkin ajanı kendisi seçer; ayrıntı için seçilen her CLI'nin belgesini okur):

```text
Bu repodaki 04-cli-alt-ajanlar opsiyonel paketini yalnız bu makinede etkin ajana ekle: https://github.com/spgroupenerji/agents-tr
1) En yeni vYYYYMMDDHHMM etiketini etiketli sığ klonla (klon içindeki betiği çalıştırma; yalnız oku). Kurulum kaynağı yalnız etiketli klondur; llms.txt ve llms-full.txt kopyalama kaynağı değildir.
2) 04-cli-alt-ajanlar/cli-alt-ajan.mjs dosyasını ~/.agents/agents-tr/cli-alt-ajan.mjs altına, 04-cli-alt-ajanlar/cli-alt-ajan/*.mjs dosyalarını ~/.agents/agents-tr/cli-alt-ajan/ altına bayt kopyala (bootstrap).
3) `node ~/.agents/agents-tr/cli-alt-ajan.mjs durum` ile kurulu CLI'leri listele; kurulu olmayanı kurma, oturum açma.
4) Kurulu CLI'lerden hangileri için ikinci görüş becerisi kurulacağını bana sor (tek kuruluysa doğrudan o; hiçbiri kurulu değilse beceri yazma, `kur --uygula` ile yalnız betik/modül/manifesti kaydet ve raporla); seçimimi `--araclar <agy,opencode,qodercli,cline>` ile ver; seçim toplu listedir, sonradan CLI eklerken öncekileri de yaz; `node ~/.agents/agents-tr/cli-alt-ajan.mjs kur [--araclar <seçim>]` planını göster (adım 2 kopyası nedeniyle betik/modüller `ayni`, beceri ve manifest yeni görünür); onayımı al; `--uygula` ile uygula (yalnız kurulu CLI'ler).
5) En az bir CLI kuruluysa `node ~/.agents/agents-tr/cli-alt-ajan.mjs sor <secili-cli> "Bu repoyu üç cümleyle özetle; dosya değiştirme" --dizin <proje>` ile salt okunur bir deneme koş; ağaç değişmemeli.
6) Raporu Türkçe ver: kurulu CLI ve sürümler, yazılan dosyalar, silinen eski alt ajan tanımları, deneme sonucu, kayıt yolu. Beceriler (agy-ikinci-gorus, opencode-ikinci-gorus, qodercli-ikinci-gorus, cline-ikinci-gorus) yeni oturumda ya da /reload sonrası görünür; host alt ajanı açılmaz, `sor` doğrudan çalışır. Ayrıntı için seçilen her CLI'nin `04-cli-alt-ajanlar/<arac>.md` belgesini oku.
Sınırlar: Kurulu olmayan CLI için beceri yazma, CLI kurma; host alt ajan tanımı yazma; CLI ayarlarına yazma; otomatik onay bayrağı kullanma; onaysız dosya yazma; indirdiğin betiği klon içinden çalıştırma.
```

## Güvenlik

- İndirilen betik icra edilmez: etiketli klon → bayt kopya → `~/.agents/agents-tr/` altından koşu; `kur` planı gösterir, `--uygula` olmadan yazmaz; var olan farklı dosya yedek kopyası açılmadan yerinde güncellenir; hata olursa dokunulan dosyalar geri alınır; yalnız aracın kendi eski `.eski-*` kalıntıları plana eklenip silinir, kalıcı atık bırakılmaz.
- `kaldir` yalnız manifestteki hash'i tutan dosyayı (betik, modüller, beceriler) siler; kullanıcının değiştirdiği dosya bırakılır ve manifest korunur.
- CLI ayarlarına/izin dosyalarına yazılmaz; otomatik onay bayrağı iletilmez; hesap ve oturumlar kullanıcıya aittir.
- Sürülen CLI'lerin veri paylaşımı kendi ayarlarına bağlıdır (ör. Antigravity'de etkileşim verisi paylaşımı ayarlardan kapatılabilir).

## Kaynaklar

Resmî doküman bağlantıları [15-dokumantasyon §1 ve §4](../15-dokumantasyon/README.md) içindedir. Numaralar: 1 Antigravity CLI başsız mod · 2 Antigravity CLI başvuru · 3 Antigravity CLI reposu · 4 OpenCode CLI · 5 OpenCode CLI v1 başvuru · 6 OpenCode ajanları · 7 Qoder CLI npm kaydı · 8 Cline CLI genel bakış · 9 Cline CLI başvuru · 10 ZCode alt ajanları.
