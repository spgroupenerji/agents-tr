---
description: "Pasif araç kategorileri: video, tersine mühendislik, SEO, oyun, görsel/3B ve kod görev araçları; aç/kapat komutları, kalıcı durum ve platform yapılandırma etkisi."
version: "v202612060200"
---

# Araç Kategorileri

Kategori, birden çok aracı tek komutla açıp kapatmaya yarar. Varsayılan olarak pasiftir: MCP girdileri kapalı yazılır, beceriler `~/.agents/skills-packs/<kategori>/` altında tutulur ve etkin beceri köküne alınmaz. Kullanıcı "video araçlarını aktif et" dediğinde ilgili kategori açılır; durum platform yapılandırmalarına, beceri köküne ve `~/.agents/kategori-durum.json` dosyasına yazılır, ajan yeniden başlatıldığında da açık kalır. "Pasife al" dendiğinde tersi uygulanır.

Komut: `node ~/.agents/agents-tr/kategori.mjs durum | ac <kategori> | kapat <kategori> | varsayilan`. `--dry-run` değişiklik yapmadan planı, `--json` makine okunur çıktı verir. Betik ve bu belge `~/.agents/agents-tr/` altına birlikte kopyalanır; kanonik becerisi `kategori-yonetimi`'dir.

| Kategori | Varsayılan | MCP sunucuları | Beceri desenleri | CLI / not |
| --- | --- | --- | --- | --- |
| video | pasif | inkscape, blender | anything2explainer, brag, brag-slim, hyperframes-studio, img2threejs, lemo-opuscar, remotion-to-hyperframes, teardown | Video üretim ve uygulama araçları; hyperframes ve remotion altyapısı aktiftir |
| tersine-muhendislik | pasif | craft-anything | leanrea, replica-*, reverse-any-video | craft-anything CLI paylaşımlı; MCP yalnız yapılandırılmış platformda açılır |
| seo-geo | pasif | geo-mcp, geo-optimizer, mcp-gsc | geo-optimizer, seo-expert | SEO ve GEO; Agent-Reach ve open-seo paylaşımlı |
| oyun | pasif | — | audio-design, bevy-*, camera-systems, card-game, defold-*, dialogue-systems, ebitengine-*, fps-shooter, game-*, gamedev-*, godot-*, input-systems, level-design, love2d-*, phaser-*, physics-tuning, pixijs-*, platformer, procedural-gen, puzzle, pygame-*, roblox-*, roguelike, rpg, save-systems, shader-programming, survival-crafting, threejs-*, tower-defense, unity-*, unreal-*, visual-novel | oyun motorları proje içi; beceri paketi 74 beceri |
| ofis | aktif | docling, officecli | — | Ofis grubu; kapatılabilir |
| cekirdek | aktif | context7, context-mode, chrome-devtools, yerel-araclar | hyperframes, hyperframes-cli, hyperframes-registry, media-use, kategori-yonetimi | Kapatılamaz; video altyapısı (hyperframes, remotion) aktiftir |
| kod-gorev | pasif | serena | — | Sembol/LSP işi (tanıma gitme, çağıranları bulma, güvenli yeniden adlandırma) geldiğinde açılır ve serena kullanılır; varsayılan çağrı hedefi değildir |

## Durum ve kalıcılık

- Durum kaynağı `~/.agents/kategori-durum.json`: her kategori için `durum` (`aktif`/`pasif`), `guncelleme` ve son işlemde taşınan beceri/MCP sayısı.
- MCP kapalılığı platform sözlüğüne göre yazılır: ZCode/OpenCode `enabled: false`, Antigravity `disabled: true`, DSH bloğu yorum satırı. Açma tersini uygular; DSH'de blok yorumdan çıkarılır.
- Tam şema gönderen platformda (DSH 0.1.2-rc.1) varsayılan set ortak paydadır: `context7` + `yerel-araclar`; diğer sunucular görev anında `ac` ile açılır. Şemayı erteleyen platformlarda kategori varsayılanı geçerlidir.
- Beceri taşıma tek kopyadır: pasif kategori becerileri `~/.agents/skills-packs/<kategori>/` altında durur; açınca kanonik `~/.agents/skills` köküne taşınır. WorkBuddy bağlantısı açıkken kurulur, pasifken kaldırılır. Gerçek kopya oluşturulmaz.
- Antigravity'de `context-mode` sunucusu 2.2.4 sürümünde desteklenmez; çekirdek kategori bu platformda sunucuyu açmaz, kapalı tutar. Diğer platformlarda çekirdekle açılır.
- MCP değişikliği ajan yeniden başlatılınca yüklenir; beceri ve durum değişikliği anında geçerlidir. Kapatma da aynı yolu izler.
- Pasif kategorinin CLI aracı kurulu kalır (paylaşımlı ikili); kategori becerisi ve MCP yüzeyi olmadığı için ajan onu kendiliğinden kullanmaz. Açmadan çağrılmaz.
- Sembol/LSP işi (tanıma gitme, çağıranları bulma, güvenli yeniden adlandırma) geldiğinde `ac kod-gorev` çalıştırılır; serena pasif kategoride çağrılmaz.
- Kategori birden çok platformda aynı anda uygulanır; bir platformda MCP sunucusu yoksa yalnız beceri tarafı uygulanır ve bu durum raporda görünür.

## Kategori üyeleri ve envanter

Kategori üyeleri envanter satırlarıyla eşleşir: video 43, 45-48, 50-51, 54; tersine mühendislik 15, 17, 69; SEO-GEO 62-66; oyun 6; ofis 56-57; kod görev 2; kategori yönetimi 70. Envanter satırındaki `Konum` değeri değişmez; kategori yalnız etkin/pasif durumunu yönetir. Video altyapısı (hyperframes, remotion) çekirdek kategorisindedir ve pasif video kategorisinden bağımsız olarak aktiftir.
