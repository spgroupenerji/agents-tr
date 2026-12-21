---
description: "Proje kataloğunun beceri paketi manifestleri: bölüm-paket eşlemesi, manifest biçimi ve kullanım; beceri içermeyen bölümler paket almaz."
version: "v202612210309"
---

# Beceri Paketleri

Bu dizin, katalog kaydı olmayan veya katalog kaydının beceri kapsamadığı satırların paket manifestlerini tutar. Katalog kayıtları [`../katalog.json`](../katalog.json) ile `proje-kur` üzerinden, bu paketlerdeki beceriler `skills-yukle` üzerinden kurulur; sıra önce katalog kayıtları, sonra pakettir. Paket komutu ortak `.agents/tr-yukleme.json` sahipliği nedeniyle `proje-kur` ile kurulmuş becerileri ve yönetilmeyen kullanıcı becerilerini atlar. Her manifest kaynak repoyu ve kopyalanacak beceriyi tanımlar; sürüm ve kurulum yöntemi kurulum anında resmî kaynaktan çözülür.

## Bölüm-paket eşlemesi

| Proje dizini | Paket | Kapsam |
| --- | --- | --- |
| `03-obsidian/` | `obsidian.json` | `obsidianmd/obsidian-skills` reposundan yedi Obsidian becerisi (`hepsi:true`); kanca/kural/şablon adımları `obsidian-hafiza` katalog kaydındadır |
| `05-bagimsiz-ve-icerik-araclari/` | — | `turkish-anti-ai-skill` katalog kaydıyla proje becerisi olarak `.agents/skills` altına kurulur; diğer satırlar (`OpenMontage`, `craft-anything`, `inkscape_mcp`, `rea-video`, `watermarks-remover`, `rust-anything`, `reanimate`) tek başına ayrı dizinde/izole kurulur, `.agents/skills` içine kopyalanmaz, paket yok |
| `06-oyun-gelistirme/` | `oyun.json` | oyun ve Three.js becerileri; fizik ve efekt satırları kütüphane/makine |
| `07-tersine-muhendislik/` | `tersine-muhendislik.json` | `leanrea` ve `replica-*` becerileri |
| `08-arayuz-tasarimi/` | — | `awesome-design-md` dislanan veri satırı; `impeccable` katalog kaydıyla proje becerisi olarak kurulur; beceri paketi yok |
| `09-web-kodlama-ve-hareket/` | `web-hareket.json` | `emilkowalski/skills` ve `modern-web-guidance` becerileri paketten gelir; `motion` katalog kaydı, `canvas-ui` elle kurulan dislanan satır |
| `10-programatik-video/` | `video.json` | kodla video becerileri; motor ve TTS satırları katalog stratejisiyle kurulur |
| `11-ucboyut-ve-simulasyon/` | `uc-boyut.json` | 3B/simülasyon becerileri; MCP ve kütüphane satırları katalog stratejisiyle kurulur |
| `12-seo-geo/` | `seo-geo.json` | `marketingskills` 53 becerisi (`hepsi:true`, `skills/` yolu); `geo-optimizer` katalog kaydı, `mcp-gsc` python-venv + python-mcp |

Paket manifesti yalnız beceri taşıyan dizin için açılır. `kutuphane`, `veri`, `site`, `python-venv`, `python-mcp`, `node-proje`, `node-mcp`, `ikili` ve `proje-kopya` (izole klasör) satırları ancak `katalog.json` içinde çalıştırılabilir kaydı varsa `proje-kur` ile kurulur; kaydı olmayan satır elle yorumlanarak kurulmaz, kullanıcıya bildirilir. `07` ve `04` dizinlerinin paketi olmaması eksiklik değil, bu sınırdır.

## Manifest biçimi

`<paket>.json` üç alan taşır: `paket` (manifest adı), `kaynaklar` (repo; isteğe bağlı `yol`, `beceri`, `desen`, `haric`, `hepsi`, `uyari`) ve isteğe bağlı `yeniden_adlandir`. `hepsi:true` kaynağın tüm `SKILL.md` dizinlerini seçer ve `beceri` ile birlikte kullanılamaz; eşleşmeyen `desen` hata verir. Klonlanan her upstream kaynağın çözülen HEAD commit'i ortak manifestte `commitler` alanında (repo → commit) ve dosya özetleri `ozetler` alanında saklanır. Ayrıntılı sözleşme [PROJE-KURULUM.md](../PROJE-KURULUM.md) §3–§6'dadır.

## Kullanım

```bash
node ~/.agents/agents-tr/proje-kur.mjs liste
node ~/.agents/agents-tr/proje-kur.mjs kur geo-optimizer --proje .

# Paket akışı (yalnız katalog kaydının kapsamadığı beceriler; `video` bir katalog adı değildir)
node ~/.agents/agents-tr/skills-yukle.mjs liste
node ~/.agents/agents-tr/skills-yukle.mjs yukle video --kuru-calisma
node ~/.agents/agents-tr/skills-yukle.mjs yukle video
node ~/.agents/agents-tr/skills-yukle.mjs kaldir video
```
