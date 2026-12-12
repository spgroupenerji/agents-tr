---
description: "Proje kataloğunun beceri paketi manifestleri: bölüm-paket eşlemesi, manifest biçimi ve kullanım; beceri içermeyen bölümler paket almaz."
version: "v202612121953"
---

# Beceri Paketleri

Bu dizin, katalog kaydı olmayan veya katalog kaydının beceri kapsamadığı satırların paket manifestlerini tutar. Katalog kayıtları [`../katalog.json`](../katalog.json) ile `proje-kur` üzerinden, bu paketlerdeki beceriler `skills-yukle` üzerinden kurulur; sıra önce katalog kayıtları, sonra pakettir. Paket komutu ortak `.agents/tr-yukleme.json` sahipliği nedeniyle `proje-kur` ile kurulmuş becerileri ve yönetilmeyen kullanıcı becerilerini atlar. Her manifest kaynak repoyu ve kopyalanacak beceriyi tanımlar; sürüm ve kurulum yöntemi kurulum anında resmî kaynaktan çözülür.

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

Paket manifesti yalnız beceri taşıyan dizin için açılır. `kutuphane`, `veri`, `site`, `python-venv`, `python-mcp`, `node-proje`, `node-mcp`, `ikili` ve `proje-kopya` (izole klasör) satırları ancak `katalog.json` içinde çalıştırılabilir kaydı varsa `proje-kur` ile kurulur; kaydı olmayan satır elle yorumlanarak kurulmaz, kullanıcıya bildirilir. `05` ve `08` dizinlerinin paketi olmaması eksiklik değil, bu sınırdır.

## Manifest biçimi

`<paket>.json` üç alan taşır: `paket` (manifest adı), `kaynaklar` (repo; isteğe bağlı `yol`, `beceri`, `desen`, `haric`, `hepsi`, `uyari`) ve isteğe bağlı `yeniden_adlandir`. `hepsi:true` kaynağın tüm `SKILL.md` dizinlerini seçer ve `beceri` ile birlikte kullanılamaz; eşleşmeyen `desen` hata verir. Ayrıntılı sözleşme [PROJE-KURULUM.md](../PROJE-KURULUM.md) §3–§6'dadır.

## Kullanım

```bash
node ~/.agents/agents-tr/proje-kur.mjs liste
node ~/.agents/agents-tr/proje-kur.mjs kur seo-expert --proje .

# Paket akışı (yalnız katalog kaydının kapsamadığı beceriler; `video` bir katalog adı değildir)
node ~/.agents/agents-tr/skills-yukle.mjs liste
node ~/.agents/agents-tr/skills-yukle.mjs yukle video --kuru-calisma
node ~/.agents/agents-tr/skills-yukle.mjs yukle video
node ~/.agents/agents-tr/skills-yukle.mjs kaldir video
```
