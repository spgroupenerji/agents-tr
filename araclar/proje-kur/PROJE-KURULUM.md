---
description: "Proje kataloğundan açık taleple projeye kurulum sözleşmesi: katalog kaydı, çalıştırılabilir adımlar (kopyala, pip, npm, indir, mcp, komut, sablon, kural, kanca), doğrulama, manifest ve geri alma."
version: "v202701020651"
---

# Proje Kurulum Sözleşmesi

Bu sözleşme, [proje katalogları](../../03-obsidian/README.md) içindeki bir aracın **yalnız açık kullanıcı talebiyle** bir projeye nasıl kurulacağını tanımlar. Katalog iki katmanlıdır: insan görünümü README tablosu, yürütülebilir kayıt [katalog.json](katalog.json). Kurulumu `agents-tr proje` komutu yapar (`araclar/cli-proje.mjs`; motorları `araclar/proje-kur.mjs` ve `araclar/skills-yukle.mjs`, komut satırı yüzeyi yoktur); ajan adımları elle yorumlamaz. Bölümler, numaraları, dizinleri, bölüm paketleri ve kurulum sonrası adımlar [`bolumler.json`](bolumler.json) kayıt defterindedir; her katalog kaydı ve dışlanan `bolum` alanıyla numarasını taşır.

## 1. Kapsam ve sınırlar

- 01 kurulumunda bu dizin içerik olarak okunmaz ve çalışma zamanına kopyalanmaz; altyapıyı yalnız `agents-tr proje` komutu CLI paketi içinden okur.
- Kurulum yalnız kullanıcı "şu aracı şu projeye kur" dediğinde yapılır; lisans onayı isteyen satırda kurulumdan önce ayrıca açık onay alınır.
- Global ajan yapılandırmasına, global CLI dizinine ve `~/.agents/skills` köküne yazılmaz.
- Hedef projenin git kökü ya da kullanıcının verdiği dizindir; dışına yazılmaz.
- Masaüstü uygulamaları makine düzeyindedir; proje içine kurulmaz.
- 05 grubundaki bağımsız stüdyo/uygulama satırları (`OpenMontage`, `craft-anything`, `inkscape_mcp`, `rea-video`, `watermarks-remover`, `rust-anything`, `reanimate`, `CLI-Anything`, `agent-desktop`, `logo-design-skill`, `google-maps-scraper-kit`) `proje-kur` adımı değildir; her biri tek başına ayrı dizinde kurulur, `.agents/skills` içine kopyalanmaz, yalnız final çıktılar repoya verilir. Aynı gruptaki `turkish-anti-ai-skill` bir proje becerisidir; `proje-kur` katalog kaydıyla yalnız hedef projenin `.agents/skills/turkish-anti-ai-skill` dizinine kurulur.
- 08–16 katmanlıdır: 08 tasarım kararı ve denetim, 09 web platformu, 10 video motorları ve üretim, 11 3B modelleme ve düzenleme, 15 hareket ve görsel efekt, 16 3B web ve simülasyon. Web arayüzü projeleri 08 + 09 + 15, kod tabanlı video projeleri 09 + 10 + 15 kurar; her araç tek bölümde tanımlanır, bölümlere kopyalanmaz.
- Her proje kataloğu satırı üç sınıftan birindedir: katalog kaydı, bölüm paketi (`paketler/<paket>.json`; dosya adı paket adıdır, örn. 06 → `oyun.json`; ek paketler dâhil) ya da `katalog.json` içindeki gerekçeli `dislananlar` listesi. Sınıflandırma `araclar/dogrula.mjs` ile iki yönlü denetlenir (sınıfsız satır ve hayalet kayıt hatadır). Bölüm istemi kayıtlı satırları kurar, dışlananları gerekçesiyle atlar; katalog, dışlanan ya da bölüm/ek paket kaynağı olarak sınıflandırılmamış satır görürse kurulumu durdurup bildirir. Bölüm kayıt defteri isteğe bağlı `ekPaketler` listesi taşır; bu ek paketler `--secim <paket-adı>` ile seçilir, `hepsi` temel `paket` ve katalog kayıtlarını kurar, ek paketleri kurmaz ve tüm seçimler yalnız proje dizinine yazılır. Bölüm kayıt defteri isteğe bağlı `birlikteOlmaz` çiftleri taşır; aynı seçimde yasaklı iki paket hatayla reddedilir. Manifestinde `lisans` alanı olan paket için `kur` açık `--lisans-onayi` ister; plan lisans metnini gösterir.

## 2. Akış

1. Bölümü ve satırları gör: `agents-tr proje liste --bolum <no,no>` (katalog kayıtları, bölüm ve ek paket kaynak repoları, dışlananlar).
2. Planı gör: `agents-tr proje plan --bolum <no,no> --secim <hepsi|hic|ad,ad> --proje <dizin> --platform <zcode|antigravity|opencode|dsh>`; hedef dizinler, adımlar, doğrulama, paketin kuracağı beceriler ve uyarıları, `lisans` alanı olan paketlerin lisans metinleri (`lisanslar`), dışlananların gerekçeleri, `sonAdimlar` ve yüklü kayıtlar. Etkin platform proje işaretleri/ortamdan algılanamıyorsa `--platform` zorunludur; tahmin edilmez. Seçim `hepsi` (bölümün taban kurulumu: katalog kayıtları ve taban paket; ek paketler ad listesiyle seçilir), `hic` (hiçbir şey kurulmaz) ya da `ad,ad` (katalog adı/takma adı, bölüm paketi adı, ek paket adı ya da paket beceri adı); başka bölüme ait ya da bulunamayan ad hatayla reddedilir. Seçim verilmediyse ajan `proje liste` çıktısını gösterip bölümdeki her repoyu (katalog kayıtları, bölüm/ek paket kaynakları ve dışlananlar) ayrı seçenek olarak sunan tek soruyu sorar; kaç repo varsa o kadar seçenek olur (bir seçenek = bir repo), soru aracı seçenek sınırı koyuyorsa seçenekleri bölerek sorar. Bölüm ayarı gerekiyorsa (ör. `obsidian-hafiza` için `--kasa <dizin> --proje-adi <ad>`) bu değerler plana yazılır.
3. Kur: `agents-tr proje kur` (aynı seçenekler; `kur` açık `--secim` ister; manifestinde `lisans` alanı olan paket için `--lisans-onayi` ister); önce katalog kayıtları, sonra bölüm paketi kurulur, ilk hata durdurur. Açık kullanıcı istemi kurulum onayıdır. Güncelleme (`--guncelle`), silme, kullanıcı içeriği taşıyan dosyaya dokunma ya da kullanıcının açıkça vermediği proje dışı hedefe yazma öncesi ayrı açık onay alınır. Kurulum sonrası bölüm ayarları (ör. `node <proje>/.agents/obsidian/kanca.mjs --ayarla --kasa <dizin> --proje-adi <ad>`, `--baslat`, `--durum`) plan ve uygulama kapsamındadır (`plan`/`durum` mevcut durumu gösterir).
4. Doğrula: betik `dogrula` adımlarını çalıştırır; çıkış 0 değilse kayıt `dogrulama-hatasi` olarak manifeste yazılır.
5. Kaydet: `.agents/tr-yukleme.json` kaynak, sürüm/commit, yol, tarih, beceri, MCP, pip/npm paketleri, şablon dosyaları, kural blokları ve kancaları tutar.
6. Kaldır: `agents-tr proje kaldir <ad...> --proje <dizin> --platform <zcode|antigravity|opencode|dsh>` yalnız bu kaydın sahip olduğu dosya ve girdileri siler (katalog kaydı ile paket kaydı ayrışır); `agents-tr proje temizle` projedeki tüm kayıtları geri alır, kullanıcı içeriği taşıyan kayıt manifestte kalır.

## 3. Katalog kaydı

Her kayıt `ad`, `bolum` (bölüm kayıt defterindeki iki haneli numara), isteğe bağlı `repo`/`kapsam`/`sinir`, sıralı `adimlar` ve `dogrula` taşır. `pip`/`npm` adımı taşıyan kayıt `sinir` alanında telemetri kapatma yolunu ya da `telemetri: doğrulanmalı` işaretini belirtir (§7). Kayıt olmayan satırların gerekçeli listesi `dislananlar` alanındadır (`ad`, `repo`, `neden`); `agents-tr proje liste` dışlananları da gösterir.

| Adım | Anlam | Zorunlu alan |
| --- | --- | --- |
| `kopyala` | Resmî repodan beceri dizinini `<proje>/.agents/skills` altına kopyalar | `repo`; isteğe bağlı `yol`, `beceri`, `haric` (üst düzey ad ya da `docs/demos` gibi göreli yol; eşleşen dizin bütünüyle atlanır) |
| `pip` | Proje venv'ine Python paketi kurar | `spec`, `venv` |
| `npm` | Proje `package.json` bağımlılığını kurar | `spec` |
| `indir` | Sağlama toplamı (SHA-256) doğrulanmış dosyayı proje içine indirir | `url`, `hedef`, `sha256` (zorunlu) |
| `mcp` | Proje MCP yapılandırmasına sunucu girdisi yazar | `ad`, `komut`; isteğe bağlı `venv`, `args`, `env`, `cwd`, `protokol` (`legacy` veya `2026-07-28`; varsayılan `legacy`, yalnız OpenCode) |
| `komut` | Katalog satırına özgü kurulum komutunu çalıştırır | `komut` |
| `sablon` | `araclar/proje-kur/sablonlar/` altındaki paketli dosyayı proje içine kopyalar; içerik özeti manifeste yazılır | `kaynak`, `hedef` |
| `kural` | Proje kural dosyasına (`AGENTS.md` varsayılan) işaretli yönetilen blok ekler veya aynı adlı bloğu yerinde günceller | `ad`, `kaynak`; isteğe bağlı `dosya` |
| `kanca` | Platform çalışma alanı kancasını yazar: ZCode `.zcode/config.json`, Antigravity `.agents/hooks.json` | `ad`, `betik`, `olaylar`; isteğe bağlı `zamanAsimiMs` |

Doğrulama tipleri `dosya`, `komut`, `json`, `mcp` (initialize + `tools/list`) ve `icerik` (dosyada desen). Doğrulama adımı isteğe bağlı `platform` alanı taşıyabilir; yalnız o platformda çalıştırılır, diğer platformlarda `atlandi` olarak raporlanır. README tablosundaki `skill-paketi`, `python-venv`, `python-mcp` gibi etiketler **insan sınıflandırmasıdır**; yürütme `katalog.json` adımlarıdır. `paketler/` manifestleri yalnız katalog kaydı olmayan veya katalog kaydının beceri kapsamadığı satırlar için korunur: bu satırlar `agents-tr proje kur` içinde katalog kayıtlarından sonra paket bütünü olarak ya da `--secim` ile seçilen beceriler olarak kurulur ve ortak manifest sahipliği nedeniyle kurulmuş becerileri atlar. `hepsi:true` kaynağın tüm `SKILL.md` dizinlerini, `beceri` tek beceriyi, `desen` ad filtresini seçer; `hepsi:true` ile `beceri` birlikte kullanılamaz, eşleşmeyen `desen` hata verir. Bölüm kayıt defterindeki `ekPaketler` bölümün seçimli ek paketlerini listeler; `--secim <ek-paket>` ek paketi bütünüyle, `--secim <beceri>` tek beceriyi kurar.

## 4. Platform MCP

- ZCode: `<proje>/.zcode/config.json` → `mcp.servers`.
- Antigravity: `<proje>/.agents/mcp_config.json` → `mcpServers`.
- OpenCode: `<proje>/opencode.json` → `mcp.servers`; `opencode.jsonc` varsa yorumlar korunamadığı için betik yazmaz, kullanıcı girdiyi elle ekler.
- DSH: proje düzeyi yok; MCP adımı atlanır, diğer adımlar kurulur.
- Girdi platform şemasına göre yazılır: ZCode `{type: "stdio", command: <mutlak yol>, args, enabled: true, env?}`; OpenCode `{type: "local", command: [<mutlak yol>, ...args], disabled: false, environment?, protocol: "legacy"|"2026-07-28"}`; Antigravity `{command, args, env?}`. OpenCode `protocol` varsayılanı `legacy`; yeni revizyonu zorunlu kılan sunucu kayıtta `protokol: "2026-07-28"` taşır. Sırlar `.env` veya gizli yöneticide tutulur, yapılandırmaya değer yazılmaz.

## 4b. Platform kancası

- **ZCode:** `<proje>/.zcode/config.json` → kök `hooks.enabled: true` ve `hooks.events.<olay>`; her kanca girdisi `{type: "process", command: <node mutlak yolu>, args: [<proje>/<betik>, "--ad", <ad>, "--platform", "zcode"], timeoutMs, statusMessage}` olarak yazılır (process kancasında `enabled` alanı yoktur; ZCode şeması dışı alan kancayı düşürür). `SessionStart` grubuna `matcher: "startup|resume|fork|clear|compact"` eklenir; `UserPromptSubmit` için matcher yazılmaz. Aynı `--ad` işaretini taşıyan eski girdi ezilir, başka kancalar korunur. ZCode çalışma alanı kancaları ilk kullanımda Settings → Hooks incelemesi ister; bu onay kullanıcıya aittir.
- **Antigravity:** `<proje>/.agents/hooks.json` → `{ "<ad>": { "<olay>": [{type: "command", command: "\"<node mutlak yolu>\" \"<proje>/<betik>\" --ad <ad> --platform antigravity", timeout: <sn>}] } }`. Antigravity komutu `cmd.exe`/`sh` üzerinden çalıştırdığı için node ve betik yolları tırnaklanır; çalışma alanı kancaları Restricted Mode'da güven onayı ister.
- **OpenCode/DSH:** Proje kancası yazılmaz; `kanca` adımı `atlananlar` kaydına `platform-desteklemiyor` olarak eklenir. Beceriler ve `kural` bloğu geçerlidir.
- **Kaldırma:** `kaldir` yalnız bu kaydın `--ad` işaretli kancalarını ve boş kalan olay gruplarını temizler; diğer kullanıcı/eklenti kancalarına dokunmaz. `--guncelle` aynı kancayı yeniden yazar, çoğaltmaz.

## 5. Sürüm ve kaynak

- Proje kayıtları `katalog.json` içindeki doğrulanmış sürümlerle (`spec`) kurulur; `@latest` yasaktır. Katalog revizyonu dışında sürüm kendiliğinden yükselmez; `--guncelle` aynı katalog sürümünü yeniden uygular, yeni upstream sürümü katalog güncellemesiyle yayınlanır.
- Python/npm paketleri açık sürümle (`==` / `@x.y.z`) kurulur; beceri kopyaları repo HEAD commit'i ile klonlanır ve commit manifeste yazılır.
- Upstream kurulum komutunu değiştirirse sözleşme değişmez; katalog kaydı ve resmî doküman güncellenir.

## 6. Manifest ve geri alma

`.agents/tr-yukleme.json` proje içinde tutulur; katalog kaydı ve paket kaydı aynı biçimi kullanır:

```json
{
  "surum": 1,
  "paketler": {
    "geo-optimizer": {
      "kaynak": "https://github.com/Auriti-Labs/geo-optimizer-skill",
      "surum": "4.31.2",
      "yol": ".agents/araclar/venv",
      "dogrulama": "komut, mcp",
      "tarih": "<ISO-8601>",
      "durum": "ok",
      "beceriler": ["geo-optimizer"],
      "mcp": [{ "ad": "geo-mcp", "platform": "zcode" }],
      "pipPaketleri": [{ "paket": "geo-optimizer-skill", "venv": ".agents/araclar/venv" }]
    }
  }
}
```

Manifest ayrıca şu kayıtları taşır: `dosyalar` (`kaynak`, `hedef`, `sha256`), `kurallar` (`ad`, `dosya`), `kancalar` (`platform`, `ad`, `dosya`, `olaylar`) ve `atlananlar`. Güncelleme önceki platform kancalarını, dosya ve kural kayıtlarını korur; aynı hedef/anahtar yenisiyle değiştirilir. Kaldırma yalnız bu kaydın sahip olduğu beceri dizinlerini, MCP girdilerini (başka kaydın da kullandığı girdi `baska-paket` olarak atlanır), pip/npm paketlerini, `indir` hedeflerini, `sablon` dosyalarını (içerik özeti değişmişse `degismis` olarak atlanır), `kural` bloklarını ve kayıtlı tüm platform kancalarını siler; başka kaydın veya kullanıcının dosyalarına dokunmaz. Kurulum sonrası düzenlenmiş beceri dosyası ya da özeti kayıtlı olmayan beceri silinmez; `degismis` veya `ozet-yok` olarak raporlanır. pip/npm kaldırma başarısız olursa kayıt silinmez, `kaldir-hatasi` olarak kalır. `komut` adımının yan etkisi geri alınamaz; manifestte `geriAlinamaz` olarak kayıtlıdır. Kurulum adım ortasında patlarsa kayıt `yarim` durumunda kalır ve `kaldir` yarım kalıntıyı da temizleyebilir.

## 7. Yasaklar

- Proje kapsamında global `npm i -g`, `uv tool install`, `pipx install`.
- Global ajan yapılandırmasına yazmak; proje becerisini `~/.agents/skills` köküne kopyalamak.
- Sürüm uydurmak, `@latest` kullanmak, doğrulanmamış ikili çalıştırmak.
- Kullanıcı onayı olmadan proje dışına yazmak; kullanıcının açıkça verdiği kasa dizini onaylıdır ve yalnız `hafiza/`, `01_calisma/<proje>/` ile proje `.agents/obsidian/` ayar dosyalarına yazılır.
- Node paketinin `postinstall` betiğini npm güvenlik politikası engelliyorsa tüm betikleri açmak; yalnız aracın gerektirdiği paket için kullanıcı onayıyla izin verilir.
- Telemetriyi açık bırakmak; her pip/npm adımında aracın resmî kapatma env/bayrağı yazılır, bilinmiyorsa kayda `doğrulanmalı` işareti konur.
- Kişisel Chrome profiline ya da çerezine dokunmak; tarayıcı gerektiren satır yalnız ayrılan Chrome'un izole profiliyle (ya da aracın kendi izole profiliyle) çalışır. Kişisel Chrome girişini kopyalayan araç katalogda tutulmaz (bkz. 12 Agent-Reach satırı).
- Kanca ve kural adımlarını global ajan/OS yapılandırmasına yazmak; kanca yalnız proje içindeki betiği çalıştırır ve ağ çağrısı yapmaz. Kanca kurulumu plan ve onay kapsamındadır.
- Kayıtsız satırı elle yorumlayıp kurmak; katalog/paket kaydı olmayan ve `dislananlar` listesinde gerekçesiyle sayılmayan satır bu sözleşmeyle kurulmaz, kullanıcıya bildirilir. `dislananlar` satırları gerekçesi okunarak atlanır; gerekçesiz dışlama yapılmaz.
