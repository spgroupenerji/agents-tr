---
description: "Proje kataloğunun beceri paketi manifestleri: bölüm-paket eşlemesi, manifest biçimi ve kullanım; beceri içermeyen bölümler paket almaz."
version: "v202701020417"
---

# Beceri Paketleri

Bu dizin, katalog kaydı olmayan veya katalog kaydının beceri kapsamadığı satırların paket manifestlerini tutar. Katalog kayıtları [`../katalog.json`](../katalog.json) ile `agents-tr proje` komutunda önce katalog kaydı olarak, bu paketlerdeki beceriler sonra bölüm paketi olarak kurulur; bölüm–paket eşlemesi [`../bolumler.json`](../bolumler.json) kayıt defterindedir ve `--secim ad,ad` paket içinden tek beceri seçer. Bölüm kayıt defterindeki isteğe bağlı `ekPaketler` bölümün seçimli ek paketlerini listeler: `hepsi` yalnız temel `paket`i kurar, `--secim <ek-paket>` ek paketi bütünüyle kurar, `--secim <beceri>` tek beceriyi seçer. Paket komutu ortak `.agents/tr-yukleme.json` sahipliği nedeniyle `proje-kur` ile kurulmuş becerileri ve yönetilmeyen kullanıcı becerilerini atlar. Her manifest kaynak repoyu ve kopyalanacak beceriyi tanımlar; sürüm ve kurulum yöntemi kurulum anında resmî kaynaktan çözülür.

## Bölüm-paket eşlemesi

| Proje dizini | Paket | Kapsam |
| --- | --- | --- |
| `03-obsidian/` | — | `obsidian-skills` (4 seçili beceri) `02-opsiyoneller`de global opsiyoneldir; `obsidian-hafiza` (kanca/kural/şablon) katalog kaydıyla kurulur ve global beceri varlığını denetler |
| `05-bagimsiz-ve-icerik-araclari/` | — | `turkish-anti-ai-skill` katalog kaydıyla proje becerisi olarak `.agents/skills` altına kurulur; diğer satırlar (`OpenMontage`, `craft-anything`, `inkscape_mcp`, `rea-video`, `watermarks-remover`, `rust-anything`, `reanimate`) tek başına ayrı dizinde/izole kurulur, `.agents/skills` içine kopyalanmaz, paket yok |
| `06-oyun-gelistirme/` | `oyun.json` + `oyun-godot`, `oyun-unity`, `oyun-unreal`, `oyun-web`, `oyun-diger`, `oyun-ekstra` | `oyun` çekirdeği (`router` + `workflows`); ek paketler motora göre seçilir (`oyun-web` = web-engines + Three.js); `oyun-ekstra` = `disciplines` + `genres`; kütüphane/araç satırları dışlanır |
| `07-tersine-muhendislik/` | `tersine-muhendislik.json` | `leanrea` ve `replica-*` becerileri |
| `08-arayuz-tasarimi/` | — | `awesome-design-md` dislanan veri satırı; `impeccable` katalog kaydıyla proje becerisi olarak kurulur; beceri paketi yok |
| `09-web-platform/` | `web-platform.json` | `emilkowalski/skills` ve `modern-web-guidance` becerileri paketten gelir; katalog kaydı ve dışlanan satır yok |
| `10-programatik-video/` | `video.json` | `lemo-opuscar`, `kalem` ve `referans` becerileri paketten gelir; `cinetic` (beceri), `maskot` (beceri + Python venv), `ffmpeg-skill` (beceri), `hyperframes` ve `remotion` (npm) katalog kaydıyla kurulur (paket kaynağı katalog kaydıyla aynı adı taşıyamaz) |
| `11-ucboyut-modelleme/` | `uc-boyut.json` | `humanoit` (12 `humanoit-*` + MCP becerisi) becerileri paketten gelir; `sculta` ve `mcp-for-blender` katalog stratejisiyle kurulur; humanoit editörü ve MCP eşleştirmesi makine düzeyinde elle yapılır |
| `12-seo-geo/` | `seo-geo.json` | `marketingskills` 53 becerisi (`hepsi:true`, `skills/` yolu); `geo-optimizer` katalog kaydı, `mcp-gsc` python-venv + python-mcp |
| `13-mobil-uygulama/` | `mobil-uygulama.json` + `mobil-uygulama-android`, `mobil-uygulama-argent` | `agent-device` (5 beceri, taban); ek paketler `mobil-uygulama-android` (`awesome-android-agent-skills`, 17 beceri) ve `mobil-uygulama-argent` (`argent`, 6 beceri); Android `mobil-uygulama,mobil-uygulama-android`, React Native/Expo `mobil-uygulama-argent` seçilir; `mobil-uygulama` ile `mobil-uygulama-argent` birlikte seçilmez; `mobile-mcp` ve `Maestro` dışlanan elle kurulum satırlarıdır |
| `14-mobil-magaza-uyum/` | `mobil-magaza.json` | `app-store-compliance` (2 beceri: `app-store-audit`, `app-store-compliance`) paketten gelir; lisans OpenRoots ORA 2.3 onayı kurulumdan önce kullanıcıdan alınır; `MobSF`, `fastlane` ve `Privado` dışlanan elle kurulum satırlarıdır |
| `15-hareket-ve-gorsel-efekt/` | — | `motion` katalog kaydı (npm), `canvas-ui` dışlanan elle kurulum satırı; beceri paketi yok |
| `16-ucboyut-web-ve-simulasyon/` | `uc-boyut-web.json` | `img2threejs` ve `teardown` becerileri paketten gelir; `cpp-3d-styles` katalog stratejisiyle kurulur |

Paket manifesti yalnız beceri taşıyan dizin için açılır. `kutuphane`, `veri`, `site`, `python-venv`, `python-mcp`, `node-proje`, `node-mcp`, `ikili` ve `proje-kopya` (izole klasör) satırları ancak `katalog.json` içinde çalıştırılabilir kaydı varsa `proje-kur` ile kurulur; kaydı olmayan satır elle yorumlanarak kurulmaz, kullanıcıya bildirilir. Paketi olmayan bölümlerde (`04`, `03`, `05`, `08`, `15`) paket bulunmaması eksiklik değil, bu sınırdır.

## Manifest biçimi

`<paket>.json` üç alan taşır: `paket` (manifest adı), `kaynaklar` (repo; isteğe bağlı `yol`, `beceri`, `desen`, `haric`, `hepsi`, `uyari`); isteğe bağlı `lisans` (açık onay kapısı: kur `--lisans-onayi` ister, plan lisans metnini gösterir) ve `yeniden_adlandir` alanları taşınabilir. `hepsi:true` kaynağın tüm `SKILL.md` dizinlerini seçer ve `beceri` ile birlikte kullanılamaz; eşleşmeyen `desen` hata verir. Klonlanan her upstream kaynağın çözülen HEAD commit'i ortak manifestte `commitler` alanında (repo → commit) ve dosya özetleri `ozetler` alanında saklanır. Ayrıntılı sözleşme [PROJE-KURULUM.md](../PROJE-KURULUM.md) §3–§6'dadır.

## Kullanım

```bash
agents-tr proje liste --bolum 12
agents-tr proje kur --bolum 12 --secim geo-optimizer --proje . --platform <etkin platform>

# Bölüm 10 (video): önce katalog kayıtları, sonra `video` paketindeki beceriler
agents-tr proje liste --bolum 10
agents-tr proje plan --bolum 10 --secim hepsi --proje . --platform <etkin platform>
agents-tr proje kur --bolum 10 --secim video --proje . --platform <etkin platform>
agents-tr proje kaldir video --proje . --platform <etkin platform>

# Bölüm 06 (oyun): çekirdek + motor paketi (Godot)
agents-tr proje kur --bolum 06 --secim oyun,oyun-godot --proje . --platform <etkin platform>
```
