---
description: "Proje kataloğunun beceri paketi manifestleri: bölüm-paket eşlemesi, manifest biçimi ve kullanım; beceri içermeyen bölümler paket almaz."
version: "v202612120629"
---

# Beceri Paketleri

Bu dizin, [proje kataloğunun](../../../02-seo-geo/README.md) **beceri** satırlarını paketleyen eski manifestleri tutar. Yeni yürütülebilir kayıt [`../katalog.json`](../katalog.json) dosyasıdır; `skills-yukle` yalnız buradaki paketler için korunur, yeni kurulumda `proje-kur` kullanılır. Her manifest kaynak repoyu ve kopyalanacak beceriyi tanımlar; sürüm ve kurulum yöntemi kurulum anında resmî kaynaktan çözülür.

## Bölüm-paket eşlemesi

| Proje dizini | Paket | Kapsam |
| --- | --- | --- |
| `02-seo-geo/` | `seo-geo.json` | `seo-expert` ve `geo-optimizer` becerileri; diğer satırlar `python-venv` / `python-mcp` |
| `03-oyun-gelistirme/` | `oyun.json` | oyun ve Three.js becerileri; fizik ve efekt satırları kütüphane/makine |
| `04-tersine-muhendislik/` | `tersine-muhendislik.json` | `leanrea` ve `replica-*` becerileri |
| `05-arayuz-tasarimi/` | — | veri, site ve kütüphane satırları katalog stratejisiyle kurulur; beceri paketi yok |
| `06-programatik-video/` | `video.json` | kodla video becerileri; motor ve TTS satırları katalog stratejisiyle kurulur |
| `07-ucboyut-ve-simulasyon/` | `uc-boyut.json` | 3B/simulasyon becerileri; MCP ve kütüphane satırları katalog stratejisiyle kurulur |
| `08-bagimsiz-uygulamalar/` | — | Her biri tek başına ayrı dizinde kurulur; `.agents/skills` içine kopyalanmaz, paket yok, izole/makine kurulumu |

Paket manifesti yalnız beceri taşıyan dizin için açılır. `kutuphane`, `veri`, `site`, `python-venv`, `python-mcp`, `node-proje`, `node-mcp`, `ikili` ve `proje-kopya` (izole klasör) satırları katalogdaki **Kurulum stratejisi** sütunuyla kurulur; `05` ve `08` dizinlerinin paketi olmaması eksiklik değil, bu sınırdır.

## Manifest biçimi

`<paket>.json` üç alan taşır: `paket` (manifest adı), `kaynaklar` (repo; isteğe bağlı `yol`, `beceri`, `hepsi`, `desen`, `haric`) ve isteğe bağlı `yeniden_adlandir`. Ayrıntılı sözleşme [PROJE-KURULUM.md](../PROJE-KURULUM.md) §3–§6'dadır.

## Kullanım

```bash
node ~/.agents/agents-tr/proje-kur.mjs liste
node ~/.agents/agents-tr/proje-kur.mjs kur video --proje .
node ~/.agents/agents-tr/proje-kur.mjs kaldir video --proje .

# Eski paket akışı (korunur)
node ~/.agents/agents-tr/skills-yukle.mjs liste
node ~/.agents/agents-tr/skills-yukle.mjs yukle video
node ~/.agents/agents-tr/skills-yukle.mjs kaldir video
```
