---
description: "CLI alt ajanları: makinede kurulu kodlama ajanı CLI'lerini (agy, opencode, qodercli, cline) ana ajan adına normal tam kapasiteli ajan olarak başsız çalıştıran köprü (durum, calistir, kur, kaldir); ana ajan talimatı doğrudan CLI ajanına verilir, ana ajanın sınır bloğu ve isteğe bağlı salt okunur kip uygulanır; tek cli-alt-ajan becerisi en az bir CLI kuruluysa yazılır. Opsiyonel paket; kendi kurulum promptuyla eklenir."
version: "v202701020129"
---

# 04. CLI Alt Ajanları (Görev Devri)

> **Durum (2027-01-02):** tek betik (`cli-alt-ajan.mjs`), tek beceri (`cli-alt-ajan`) ve bu belge. CLI başına adaptör, belge, beceri ve seçim akışı yoktur; farklar betikteki adaptör tablosundadır. [CLI tablosu](#cli-tablosu) her CLI'nin başsız çağrısını ve bu makinedeki doğrulanmış durumunu taşır.

## Amaç

Ana kodlama ajanı (ZCode, Antigravity, OpenCode), makinede kurulu başka bir kodlama ajanının CLI'sini (agy, opencode, qodercli, cline) başsız çalıştırır ve ona **normal, tam kapasiteli bir ajan** gibi görev devreder: hedef, kapsam, kısıtlar ve kabul ölçütü ana ajanın talimatındadır. Sürülen CLI kendi sürecinde, kendi hesabı ve kotasıyla koşar. Koşu ana ajanın kendi komutudur; ev sahibi alt ajanı açılmaz.

Ana ajanın sınırları alt ajana da uygulanır: betik her talimatı sabit sınır bloğuyla sarar — yalnız çalışma dizini ve görev kapsamı, istenmeyen dosya/değişiklik/atık yok, geri dönüşü zor ya da yıkıcı işlem yok, paket kurma ve CLI ayarı değiştirme yok, otomatik onay bayrağı yok, sır ve kişisel veri yazılmaz, yanıt Türkçe ve kanıtlı. `--salt-okunur` inceleme görevlerinde dosya değiştirmeyi ve komut çalıştırmayı kapatır.

## Kapsam

- **Opsiyoneldir, el kurulumu değildir.** Kendi kurulum promptu vardır; yapıştırılınca yalnız söylenen ajana eklenir. Global kurulum ve güncelleme bu dizine dokunmaz (`KURULUM.md` §0 madde 12).
- **Kurulu olan kullanılır.** Dört CLI aranır; kurulu olmayan kurulmaz, hesap açılmaz, oturum açılmaz.
- **Dışında:** sürülen CLI'lerin kurulumu ve hesap/yetkilendirme yönetimi; kişisel tarayıcı; VS Code (Copilot).

## Nasıl çalışır

Giriş `cli-alt-ajan.mjs` (tek dosya, yalnız Node çekirdek modülleri) `~/.agents/agents-tr/cli-alt-ajan.mjs` altına bayt kopya olarak kurulur; tek beceri `~/.agents/skills/cli-alt-ajan/SKILL.md` olarak yazılır; manifest `~/.agents/agents-tr/cli-alt-ajan.json`.

### CLI tablosu

| CLI | Normal koşu | Salt okunur (`--salt-okunur`) | Çıktı | Bu makinedeki durum (2027-01-02) |
| --- | --- | --- | --- | --- |
| agy | `agy -p "<istek>" --output-format json --mode accept-edits --print-timeout <sn>s` | `--mode plan` | JSON zarf: `status`, `response`, `error`, `denied_actions` | 1.6.7 kurulu; dosya yazma canlı doğrulandı (`accept-edits`, MCP kullanmadan) |
| opencode | `opencode run "<istek>" --format json` (varsayılan ajan) | `--agent explore` | satır satır JSON olay; son metin olayının `part.text` alanı | v2.7.0 kurulu; dosya yazma canlı doğrulandı |
| qodercli | `qodercli -p "<istek>"` | aynı komut; salt okunurluk istek sınırıyla | düz metin | 1.2.6 kurulu; canlı koşu 403 (hesap/plan) — `doğrulanmalı` |
| cline | `cline "<istek>" --json -c <dizin> -t <sn>` | ek `-p` (plan modu) | NDJSON; `run_result.text` | bu makinede kurulu değil — `doğrulanmalı` |

**Ölçülen ayrıntılar:**
- `agy --help` kullanım metnini stderr'e yazar; `--mode plan` ile `--disable-slash-commands` birlikte verilmez. Başsız kipte onay gerektiren MCP araçları otomatik reddedilir (`denied_actions: [{"action":"mcp"}]`) → istem notu MCP araçlarını kullanmamayı söyler; `--mode accept-edits` ile yerleşik dosya araçları çalışır. Çalışma dizinine `.serena/` yazabilir (bilinen yazma).
- `opencode run --help`: `--agent`, `--format`, `--model`, `--session`, `--file`; `--dir` yoktur, çalışma dizini sürecin cwd'sidir. `--agent explore` salt okunur yerleşik ajandır; varsayılan ajan dosya yazar ve global kural dosyasını (`~/.config/opencode/AGENTS.md`) uygular. `.serena/` yazabilir.
- `qodercli` bayrakları: `-p/--print`, `--permission-mode` (`default`, `accept_edits`, `bypass_permissions`, `dont_ask`, `auto`), `--tools`, `--append-system-prompt`, `-w/--cwd`. Bu makinede 2027-01-02 canlı koşu `403` döndü (`pricingUrl`); çıktı düz metindir, başarı ölçütü çıkış 0 ve dolu stdout'tur (`doğrulanmalı`).
- `cline` kaynak 8–9: `-p` plan modudur, varsayılan mod yolo'dur; otomatik onay bayrağı geçilmez. Bu makinede kurulu değil, çıktı şeması ve izin davranışı `doğrulanmalı`.
- Windows'ta `.cmd/.bat` kısayolu Node betiği ya da yerel `.exe` hedefi çözülürse hedef doğrudan (cmd.exe olmadan) koşulur; hedefi çözülemeyen kısayol yalnız güvenli argümanlarda (satır sonu ve `%` içermeyen) `cmd.exe` ile çalışır; talimat bu koşulu taşımadığından bu durumda açık hata verilir.

### Komutlar

| Komut | Ne yapar |
| --- | --- |
| `durum [--json]` | PATH'te kurulu CLI'leri, sürümlerini ve beklenen bayraklarını denetler; hiçbir şey kurmaz |
| `calistir <arac> "<talimat>" [--dizin <repo>] [--zaman-asimi <sn>] [--salt-okunur] [--json]` | Talimatı sınır bloğuyla sarar, CLI ajanını başsız çalıştırır; yanıtı, süreyi ve notları döndürür |
| `kur [--plan/--uygula] [--kok <dizin>] [--json]` | Betiği, en az bir CLI kuruluysa tek `cli-alt-ajan` becerisini ve manifesti yazar; bayraksız/`--plan` yalnız plan; eski per-CLI becerileri, modül klasörünü ve eski host alt ajan tanımlarını hash tutuyorsa siler; kullanıcının değiştirdiğini bırakır |
| `kaldir [--plan/--uygula] [--kok <dizin>] [--json]` | Manifeste göre kaldırır; kullanıcının değiştirdiği dosyaya ve kapsam dışı hedefe dokunmaz |

**Çıkış kodları:** `0` tamam · `2` kullanım hatası · `3` CLI kurulu değil · `4` koşu hatası (CLI hatası, zaman aşımı, ayrıştırılamayan çıktı).

### Sınır bloğu ve salt okunur kip

- Betik talimatı sabit sınır satırlarıyla sarar: çalışma dizini ve görev kapsamı; geri dönüşü zor/yıkıcı işlem yok; paket kurma, güncelleme, CLI ayarı değiştirme, otomatik onay bayrağı yok; sır ve kişisel veri yok; iddia dosya:satır kanıtına bağlı; doğrulanmamış bilgi `doğrulanmalı`; yanıt Türkçe.
- `--salt-okunur`: sınıra "Salt okunur inceleme: hiçbir dosya oluşturma, değiştirme ya da silme; komut çalıştırma; yalnızca incele ve yanıtla." satırını ekler ve CLI'nin kendi salt okunur kipini seçer (`agy --mode plan`, `opencode --agent explore`, `cline -p`); `qodercli` bu makinede doğrulanmadı.
- CLI'ye özgü istem notu adaptör tablosundadır (ör. `agy`: başsız MCP araçlarını kullanma).

## Kurulum promptu

Bir ajana yapıştırılacak metin (etkin ajanı kendisi seçer):

```text
Bu repodaki 04-cli-alt-ajanlar opsiyonel paketini yalnız bu makinede etkin ajana ekle: https://github.com/spgroupenerji/agents-tr
1) En yeni vYYYYMMDDHHMM etiketini etiketli sığ klonla (klon içindeki betiği çalıştırma; yalnız oku). Kurulum kaynağı yalnız etiketli klondur; llms.txt ve llms-full.txt kopyalama kaynağı değildir.
2) 04-cli-alt-ajanlar/cli-alt-ajan.mjs dosyasını ~/.agents/agents-tr/cli-alt-ajan.mjs altına bayt kopyala (bootstrap).
3) `node ~/.agents/agents-tr/cli-alt-ajan.mjs durum` ile kurulu CLI'leri listele; kurulu olmayanı kurma, oturum açma.
4) `node ~/.agents/agents-tr/cli-alt-ajan.mjs kur` planını göster (en az bir CLI kuruluysa tek cli-alt-ajan becerisi yazılır; hiçbiri kurulu değilse beceri yazılmaz); onayımı al; `--uygula` ile uygula.
5) En az bir CLI kuruluysa `node ~/.agents/agents-tr/cli-alt-ajan.mjs calistir <secili-cli> "Bu repoyu üç cümleyle özetle" --dizin <proje> --salt-okunur` ile salt okunur bir deneme koş; ağaç değişmemeli.
6) Raporu Türkçe ver: kurulu CLI ve sürümler, yazılan dosyalar, silinen eski dosyalar (varsa), deneme sonucu. `cli-alt-ajan` becerisi yeni oturumda ya da /reload sonrası görünür; ana ajan `calistir` komutunu doğrudan çalıştırır.
Sınırlar: Kurulu olmayan CLI için beceri yazma, CLI kurma; CLI ayarlarına yazma; otomatik onay bayrağı kullanma; onaysız dosya yazma; indirdiğin betiği klon içinden çalıştırma.
```

## Güvenlik

- İndirilen betik icra edilmez: etiketli klon → bayt kopya → `~/.agents/agents-tr/` altından koşu; `kur` planı gösterir, `--uygula` olmadan yazmaz; var olan farklı dosya yedek kopyası açılmadan yerinde güncellenir; hata olursa dokunulan dosyalar geri alınır; yalnız aracın kendi eski `.eski-*` kalıntıları plana eklenip silinir, kalıcı atık bırakılmaz.
- `kaldir` yalnız manifestteki hash'i tutan dosyayı siler; kullanıcının değiştirdiği dosya bırakılır ve manifest korunur.
- `calistir` otomatik onay bayraklarını (`--dangerously-skip-permissions`, `--auto`, `--auto-approve`, `--yolo`) hiçbir zaman iletmez; CLI ayarlarına/izin dosyalarına yazmaz; sürülen CLI'nin veri paylaşımı kendi ayarlarına bağlıdır.
- Yanıt ve hata metni ev yollarından (`%USERPROFILE%`, `%LOCALAPPDATA%`, `%APPDATA%`, `%HOME%`) ve yaygın sır kalıplarından (GitHub/API belirteci, JWT, Bearer/Basic, `token`/`secret`/`password`/`parola`/`api_key` değerleri, URL kimlik bilgileri) `[MASKELI]` ile arındırılır. Yine de sır/kişisel veri taşıyan istem gönderilmez.
- Hesap ve oturumlar kullanıcıya aittir; CLI kurmaz, oturum açmaz.

## Kaynaklar

Resmî doküman bağlantıları [15-dokumantasyon §1 ve §4](../15-dokumantasyon/README.md) içindedir. Numaralar: 1 Antigravity CLI başsız mod · 2 Antigravity CLI başvuru · 3 Antigravity CLI reposu · 4 OpenCode CLI · 5 OpenCode CLI v1 başvuru · 6 OpenCode ajanları · 7 Qoder CLI npm kaydı · 8 Cline CLI genel bakış · 9 Cline CLI başvuru · 10 ZCode alt ajanları.
