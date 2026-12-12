---
description: "Proje kataloğundan açık taleple projeye kurulum sözleşmesi: katalog kaydı, çalıştırılabilir adımlar, doğrulama, manifest ve geri alma."
version: "v202612120607"
---

# Proje Kurulum Sözleşmesi

Bu sözleşme, [README.md](README.md) kataloğundaki bir aracın **yalnız açık kullanıcı talebiyle** bir projeye nasıl kurulacağını tanımlar. Katalog iki katmanlıdır: insan görünümü README tablosu, yürütülebilir kayıt [katalog.json](katalog.json). Kurulumu `proje-kur` betiği yapar; ajan adımları elle yorumlamaz.

## 1. Kapsam ve sınırlar

- 01 kurulumunda bu dizin içerik olarak okunmaz; yalnız `README.md`, `linkler.md`, `PROJE-KURULUM.md`, `paketler/` ve `katalog.json` `~/.agents/agents-tr/proje-kur/` altına bayt kopyası alınır.
- Kurulum yalnız kullanıcı "şu aracı şu projeye kur" dediğinde yapılır.
- Global ajan yapılandırmasına, global CLI dizinine ve `~/.agents/skills` köküne yazılmaz.
- Hedef projenin git kökü ya da kullanıcının verdiği dizindir; dışına yazılmaz.
- Masaüstü uygulamaları makine düzeyindedir; proje içine kurulmaz.
- Katalog §7'deki bağımsız stüdyo/uygulama satırları (`OpenMontage`, `craft-anything`, `inkscape_mcp`, `rea-video`, `watermarks-remover`, `turkish-anti-ai-skill`) `proje-kur` adımı değildir; her biri tek başına ayrı dizinde kurulur, `.agents/skills` içine kopyalanmaz, yalnız final çıktılar repoya verilir.

## 2. Akış

1. Katalogdan kaydı bul: `proje-kur liste` ve `proje-kur plan <ad|url>`.
2. Planı gör: hedef dizinler, adımlar, doğrulama.
3. Kur: `proje-kur kur <ad...> --proje <dizin> --platform <zcode|antigravity|opencode|dsh>`.
4. Doğrula: betik `dogrula` adımlarını çalıştırır; çıkış 0 değilse kayıt `dogrulama-hatasi` olarak manifeste yazılır.
5. Kaydet: `.agents/tr-yukleme.json` kaynak, sürüm/commit, yol, tarih, beceri, MCP ve pip/npm paketlerini tutar.
6. Kaldır: `proje-kur kaldir <ad> --proje <dizin>` yalnız bu kaydın sahip olduğu dosya ve girdileri siler.

## 3. Katalog kaydı

Her kayıt `ad`, isteğe bağlı `repo`/`kapsam`/`sinir`, sıralı `adimlar` ve `dogrula` taşır.

| Adım | Anlam | Zorunlu alan |
| --- | --- | --- |
| `kopyala` | Resmî repodan beceri dizinini `<proje>/.agents/skills` altına kopyalar | `repo`; isteğe bağlı `yol`, `beceri`, `haric` |
| `pip` | Proje venv'ine Python paketi kurar | `spec`, `venv` |
| `npm` | Proje `package.json` bağımlılığını kurar | `spec` |
| `indir` | Sağlama toplamı doğrulanmış dosyayı proje içine indirir | `url`, `hedef`; isteğe bağlı `sha256` |
| `mcp` | Proje MCP yapılandırmasına sunucu girdisi yazar | `ad`, `komut`; isteğe bağlı `venv`, `args`, `env`, `cwd` |
| `komut` | Katalog satırına özgü kurulum komutunu çalıştırır | `komut` |

Doğrulama tipleri `dosya`, `komut`, `json` ve `mcp` (initialize + `tools/list`). README tablosundaki `skill-paketi`, `python-venv`, `python-mcp` gibi etiketler **insan sınıflandırmasıdır**; yürütme `katalog.json` adımlarıdır. Eski `paketler/` manifestleri `skills-yukle` akışı için korunur; yeni kurulumda `proje-kur` kullanılır.

## 4. Platform MCP

- ZCode: `<proje>/.zcode/config.json` → `mcp.servers`.
- Antigravity: `<proje>/.agents/mcp_config.json` → `mcpServers`.
- OpenCode: `<proje>/opencode.json` → `mcp.servers`; `opencode.jsonc` varsa yorumlar korunamadığı için betik yazmaz, kullanıcı girdiyi elle ekler.
- DSH: proje düzeyi yok; MCP adımı atlanır, diğer adımlar kurulur.
- Girdi `{command: <proje içi mutlak yol>, args, env}` olur; sırlar `.env` veya gizli yöneticide tutulur, yapılandırmaya değer yazılmaz.

## 5. Sürüm ve kaynak

- Sürüm kurulum anında resmî kaynaktan (PyPI, npm, GitHub release) çözülür; `@latest` yasaktır.
- Python/npm paketleri açık sürümle (`==` / `@x.y.z`) kurulur; beceri kopyaları git commit'i ile manifeste yazılır.
- Upstream kurulum komutunu değiştirirse sözleşme değişmez; katalog kaydı ve resmî doküman güncellenir.

## 6. Manifest ve geri alma

`.agents/tr-yukleme.json` proje içinde tutulur; `skills-yukle` ile aynı biçimi kullanır:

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

Kaldırma yalnız bu kaydın sahip olduğu beceri dizinlerini, MCP girdilerini ve pip/npm paketlerini siler; başka kaydın veya kullanıcının dosyalarına dokunmaz.

## 7. Yasaklar

- Proje kapsamında global `npm i -g`, `uv tool install`, `pipx install`.
- Global ajan yapılandırmasına yazmak; proje becerisini `~/.agents/skills` köküne kopyalamak.
- Sürüm uydurmak, `@latest` kullanmak, doğrulanmamış ikili çalıştırmak.
- Kullanıcı onayı olmadan proje dışına yazmak.
- Node paketinin `postinstall` betiğini npm güvenlik politikası engelliyorsa tüm betikleri açmak; yalnız aracın gerektirdiği paket için kullanıcı onayıyla izin verilir.
