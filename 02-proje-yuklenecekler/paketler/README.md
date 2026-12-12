---
description: "Proje kataloğunun beceri paketi manifestleri: bölüm-paket eşlemesi, manifest biçimi ve kullanım; beceri içermeyen bölümler paket almaz."
version: "v202612120559"
---

# Beceri Paketleri

Bu dizin, [proje kataloğunun](../README.md) **beceri** satırlarını paketleyen eski manifestleri tutar. Yeni yürütülebilir kayıt [`../katalog.json`](../katalog.json) dosyasıdır; `skills-yukle` yalnız buradaki paketler için korunur, yeni kurulumda `proje-kur` kullanılır. Her manifest kaynak repoyu ve kopyalanacak beceriyi tanımlar; sürüm ve kurulum yöntemi kurulum anında resmî kaynaktan çözülür.

## Bölüm-paket eşlemesi

| Katalog bölümü | Paket | Kapsam |
| --- | --- | --- |
| 1. SEO, GEO ve Web Araştırma | `seo-geo.json` | `seo-expert` ve `geo-optimizer` becerileri; diğer satırlar `python-venv` / `python-mcp` |
| 2. Oyun Geliştirme | `oyun.json` | oyun ve Three.js becerileri; fizik ve efekt satırları kütüphane/makine |
| 3. Tersine Mühendislik | `tersine-muhendislik.json` | `leanrea` ve `replica-*` becerileri |
| 4. Arayüz Tasarımı, Stil ve Canlı Web Hareketi | `tasarim.json` | `hallmark` ve `maskot` becerileri; veri, site ve MCP satırları katalog stratejisiyle kurulur |
| 5. Programatik Video | `video.json` | kodla video becerileri; motor ve TTS satırları katalog stratejisiyle kurulur |
| 6. 3B Modelleme ve Teknik Simülasyon | `uc-boyut.json` | 3B/simulasyon becerileri; MCP ve kütüphane satırları katalog stratejisiyle kurulur |
| 7. Bağımsız Stüdyo ve Uygulamalar | — | `OpenMontage` ve `craft-anything` `.agents/skills` içine kopyalanmaz; paket yok, izole/makine kurulumu |
| 8. Metin ve İçerik Temizleme | `icerik-temizleme.json` | `remove-ai-marks` ve `clean-user-facing-text` becerileri + Python servis; `turkish-anti-ai-skill` opsiyonel kısmi bağlantıdır, pakete girmez |

Paket manifesti yalnız beceri taşıyan bölümler için açılır. `kutuphane`, `veri`, `site`, `python-venv`, `python-mcp`, `node-proje`, `node-mcp`, `ikili` ve `proje-kopya` (izole klasör) satırları katalogdaki **Kurulum stratejisi** sütunuyla kurulur; 7. bölümün paketi olmaması eksiklik değil, bu sınırdır.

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
