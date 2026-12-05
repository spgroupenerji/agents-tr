---
name: kategori-yonetimi
version: "v202612060200"
description: "Araç kategorilerini açar ve kapatır: video, tersine-muhendislik, seo-geo, oyun, kod-gorev. Kullanıcı bir kategoriyi 'aktif et' derse kategori.mjs ac <kategori>, 'pasife al' derse kategori.mjs kapat <kategori> çalıştır; durum kalıcıdır, MCP değişikliği için ajan yeniden başlatılır. Sembol/LSP işi (tanıma gitme, çağıranları bulma, güvenli yeniden adlandırma) geldiğinde önce kod-gorev kategorisini aç."
---

# Kategori Yönetimi

Kategoriler pasif araç gruplarını tek komutla açar/kapatır. Durum üç yere birlikte yazılır: platform MCP yapılandırmaları, kanonik beceri kökü ve `~/.agents/kategori-durum.json`.

## Komutlar

- `node ~/.agents/agents-tr/kategori.mjs durum` — kategori durumları, MCP ve beceri sayıları.
- `node ~/.agents/agents-tr/kategori.mjs ac <kategori>` — MCP girdilerini açar, becerileri `~/.agents/skills-packs/<kategori>/` altından kanonik köke taşır, WorkBuddy bağlantılarını kurar.
- `node ~/.agents/agents-tr/kategori.mjs kapat <kategori>` — tersini yapar; becerileri pakete taşır, MCP girdilerini kapatır.
- `node ~/.agents/agents-tr/kategori.mjs varsayilan` — varsayılan durumu uygular (pasif kategoriler kapalı, ofis ve çekirdek açık; DSH tam şemada yalnız context7 + yerel-araclar açık).
- `--dry-run` planı gösterir, değişiklik yapmaz; `--json` makine okunur çıktı verir.

## Kategoriler

| Kategori | Varsayılan | İçerik |
| --- | --- | --- |
| video | pasif | brag, anything2explainer, img2threejs, lemo-opuscar, teardown ve ilgili üretim becerileri; inkscape, blender MCP |
| tersine-muhendislik | pasif | leanrea, replica-*, reverse-any-video; craft-anything MCP |
| seo-geo | pasif | geo-mcp, mcp-gsc; geo-optimizer, seo-expert |
| oyun | pasif | 74 oyun geliştirme becerisi (Godot, Unity, Unreal, Roblox, Bevy, Phaser, PixiJS, three.js, Defold, LÖVE, pygame) |
| ofis | aktif | docling, officecli |
| cekirdek | aktif | context7, context-mode, chrome-devtools, yerel-araclar; hyperframes ve remotion video altyapısı; kapatılamaz |
| kod-gorev | pasif | serena (sembol/LSP düzenleme); sembol/LSP işi geldiğinde açılır |

## Kurallar

- Kullanıcı "video araçlarını aktif et" derse `ac video`, "video araçlarını pasife al" derse `kapat video` çalıştır; kategori adını kullanıcının söylediği alandan eşle.
- Pasif kategorinin CLI aracı kurulu kalsa da çağrılmaz; önce kategori açılır.
- Sembol/LSP işi (tanıma gitme, çağıranları bulma, güvenli yeniden adlandırma) geldiğinde `ac kod-gorev` çalıştır; serena kategori açılmadan çağrılmaz.
- MCP değişikliği ajan yeniden başlatılınca yüklenir; beceri ve durum değişikliği anında geçerlidir. Kullanıcıya yeniden başlatma gereğini söyle.
- Beceri taşıma gerçek kopya üretmez; tek kopya paket ile kanonik kök arasında taşınır. WorkBuddy bağlantısı açıkken kurulur, pasifken kaldırılır.
- Antigravity'de `context-mode` 2.2.4 desteklenmez; `ac cekirdek` bu sunucuyu Antigravity'de açmaz, kapalı tutar.
- DSH 0.1.2-rc.1 şemaları her istekte tam gönderir; `varsayilan` bu platformda yalnız `context7` + `yerel-araclar` açar. Diğer görev araçları `ac` ile açılır.
- Çekirdek kategori kapatılmaz; ofis kapatılabilir.
- Kategori tanımı ve üyeleri `~/.agents/agents-tr/kategoriler.md` dosyasındadır; envanter satır numaralarıyla eşleşir.
