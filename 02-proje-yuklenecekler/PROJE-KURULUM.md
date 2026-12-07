---
description: "Proje kataloğundan açık taleple projeye kurulum sözleşmesi: hedef, kritik sınır, strateji sınıfı, doğrulama, manifest ve geri alma."
version: "v202612072104"
---

# Proje Kurulum Sözleşmesi

Bu sözleşme, [README.md](README.md) kataloğundaki bir aracın **yalnız açık kullanıcı talebiyle** bir projeye nasıl kurulacağını tanımlar. Amaç hedefi, kritik sınırları ve doğrulama ölçütünü vermektir; aracın tam kurulum komutunu repoda tutmak değildir. Sürüm ve yöntem kurulum anında aracın resmî kaynağından çözülür.

## 1. Kapsam ve sınırlar

- 01 kurulumunda bu dizin içerik olarak okunmaz ve buradan hiçbir araç kurulmaz; yalnız kataloğun bayt kopyası `~/.agents/agents-tr/proje-katalog/` altına alınır.
- Kurulum yalnız kullanıcı "şu aracı şu projeye kur" dediğinde yapılır; plan onaya sunulur.
- Global ajan yapılandırmasına, global CLI dizinine ve `~/.agents/skills` köküne yazılmaz.
- Hedef, projenin git kökü ya da kullanıcının verdiği dizindir; dışına yazılmaz.
- Masaüstü uygulamaları makine düzeyindedir; proje içine kurulmaz, kullanıcı bilgilendirilir.

## 2. Akış

1. **Giriş:** cache'teki katalogdan ilgili satırı oku (hedef, tür, kapsam, kritik sınırlar, doğrulama, strateji).
2. **Kaynak:** aracın resmî deposunu/dokümanını oku; kurulum yöntemini ve en güncel kararlı sürümü çöz. `@latest` ve sürümsüz `npx -y`/`uvx` kullanma.
3. **Plan:** hedef dizin, strateji, sürüm, kritik sınır, doğrulama ve geri alma adımlarını yaz; kullanıcı onayı al (açık "onaysız kur" yoksa).
4. **Kur:** yalnız proje içi hedefe, aşağıdaki strateji tablosuna göre.
5. **Doğrula:** satırdaki doğrulama ölçütünü çalıştır; kanıtı sakla.
6. **Kaydet:** `.agents/tr-yukleme.json` manifestine kimlik, sürüm, yol, tarih, kaynak ve doğrulama sonucu yaz.
7. **Raporla:** ne kuruldu, nerede, hangi sürüm, doğrulama sonucu; hata varsa geri alındı bilgisi.

## 3. Strateji sınıfları ve proje içi hedefler

| Sınıf | Hedef | Kural |
| --- | --- | --- |
| `skill-paketi` | `<proje>/.agents/skills` | Paket manifesti; beceri upstream'den talep anında gelir |
| `python-venv` | `<proje>/.agents/araclar/venv` | `uv venv` + `uv pip install`; sürüm çözülür |
| `python-mcp` | venv + proje MCP yapılandırması | Komut venv içi mutlak yoldur |
| `node-proje` | `<proje>/package.json` + `node_modules` | Proje bağımlılığı; sürüm çözülür |
| `node-mcp` | proje içi Node paketi + proje MCP yapılandırması | Komut proje içi mutlak yoldur |
| `ikili` | `<proje>/.agents/araclar/bin` | Resmî release + sağlama toplamı; MCP sunucusu ise proje MCP yapılandırmasına da yazılır |
| `kutuphane` | Proje manifesti (npm/CMake/uv) | Global kurulum yok |
| `veri` | `<proje>/.agents/veri/<ad>` | Resmî veri seti/arşiv proje içine alınır; global kurulum yok; proje köküne kopyalama kullanıcı kararıdır |
| `makine` | Makine | Masaüstü uygulaması; proje içine kurulmaz |
| `site` | — | Yalnız referans; kurulum yok |
| `proje-kopya` | `<proje>/.agents/araclar/<ad>` | Resmî repo proje içine klonlanır; kurulum betiği proje içinde çalışır |

## 4. Proje MCP yapılandırması

- Yalnız etkin platformun **proje** yapılandırmasına yazılır; global ajan yapılandırmasına yazılmaz.
- Platform proje yapılandırmasını desteklemiyorsa global yapılandırmaya yazılmaz: efemeral `npx`/`uvx` ya da platformun tek çalıştırmalık katmanı kullanılır; o da yoksa "bu platformda proje MCP desteklenmiyor" denilip durulur.
- Girdi `{command: <proje içi mutlak yol>, args, env}` olur; sırlar `.env` veya gizli yöneticide tutulur, yapılandırmaya yalnız ortam değişkeni adı yazılır.

| Platform | Proje MCP yolu | Durum |
| --- | --- | --- |
| ZCode | `.zcode/config.json` (`mcp.servers`) | Biçim ve sunucu el sıkışması 2026-12-07 pilotunda doğrulandı; canlı yükleme yeni oturumda |
| OpenCode | `opencode.jsonc` (`mcp.servers`) | Resmî belge (2026-12-07): proje yapılandırması aynı adlı sunucuyu değiştirir |
| Antigravity | `<workspace>/.agents/mcp_config.json` | Resmî belge (2026-12-07): çalışma alanına özel; genel dosyayla öncelik sırası belirtilmemiş |
| DeepSeek Harness | Proje düzeyi yok | Resmî belge (2026-12-07): `--patch` tek çalıştırma katmanı veya profil katmanı; kalıcı proje dosyası yok |

## 5. Sürüm ve kaynak

- Sürüm kurulum anında resmî kaynaktan (npm, PyPI, GitHub release) çözülür; `@latest` yasaktır.
- Çözülen sürüm manifeste ve rapora yazılır; katalogdaki sürüm yalnız bilgi kaydıdır.
- Upstream kurulum komutunu değiştirirse sözleşme değişmez; ajan yeni yolu resmî dokümandan okur. Sözleşme yalnız hedef, sınır veya doğrulama değişince güncellenir.

## 6. Manifest

`.agents/tr-yukleme.json` proje içinde tutulur; `skills-yukle` ile aynı biçimi kullanır:

```json
{
  "surum": 1,
  "paketler": {
    "edge-tts": {
      "kaynak": "https://github.com/rany2/edge-tts",
      "surum": "<çözülen sürüm>",
      "yol": ".agents/araclar/venv",
      "dogrulama": "edge-tts --help",
      "tarih": "<ISO-8601>"
    }
  }
}
```

Kaldırma yalnız bu kaydın sahip olduğu dosyaları siler; kullanıcının ve başka paketin dosyalarına dokunmaz.

## 7. Paketler

- `paketler/<paket>.json` paket üyeliğini tanımlar: kaynak repo ve beceri adı/yolu; isteğe bağlı `yeniden_adlandir` ve `haric` alanları.
- Ajan paket kaynağı olarak cache'teki `proje-katalog/paketler` manifestini okur; kaynak repoyu resmî yoldan (`git clone`) çeker ve becerileri adıyla `<proje>/.agents/skills` altına kopyalar. İsteğe bağlı olarak `skills-yukle` aynı manifesti işleyerek mekanik kopyayı yapar.
- Paket manifesti yalnız beceri taşıyan bölümler içindir; `kutuphane`, `veri`, `site`, `python-venv`, `python-mcp`, `node-proje`, `node-mcp`, `ikili` ve `proje-kopya` satırları katalogdaki strateji sınıfıyla kurulur ve manifest almaz. Bölüm-paket eşlemesi [paketler/README.md](paketler/README.md) dosyasındadır.
- Paket üyeliği hedeftir; upstream yol değişirse ajan beceriyi adıyla bulur.

## 8. Yasaklar

- Proje kapsamında global `npm i -g`, `uv tool install`, `pipx install`.
- Global ajan yapılandırmasına yazmak; proje becerisini `~/.agents/skills` köküne kopyalamak.
- Sürüm uydurmak, `@latest` kullanmak, doğrulanmamış ikili çalıştırmak.
- Kullanıcı onayı olmadan proje dışına yazmak.
- Node paketinin `postinstall` betiğini npm güvenlik politikası engelliyorsa tüm betikleri açmak; yalnız aracın gerektirdiği paket için kullanıcı onayıyla izin verilir.
