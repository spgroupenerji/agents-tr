---
description: "Pasif araç kategorileri: video, tersine mühendislik, SEO, oyun ve görsel/3B; aç/kapat komutları, kalıcı durum ve platform yapılandırma etkisi."
version: "v202612032207"
---

# Araç Kategorileri

Kategori, birden çok aracı tek komutla açıp kapatmaya yarar. Varsayılan olarak pasiftir: MCP girdileri kapalı yazılır, beceriler `~/.agents/skills-packs/<kategori>/` altında tutulur ve etkin beceri köküne alınmaz. Kullanıcı "video araçlarını aktif et" dediğinde ilgili kategori açılır; durum platform yapılandırmalarına, beceri köküne ve `~/.agents/kategori-durum.json` dosyasına yazılır, ajan yeniden başlatıldığında da açık kalır. "Pasife al" dendiğinde tersi uygulanır.

Komut: `node ~/.agents/agents-tr/kategori.mjs durum | ac <kategori> | kapat <kategori> | varsayilan`. `--dry-run` değişiklik yapmadan planı, `--json` makine okunur çıktı verir. Betik ve bu belge `~/.agents/agents-tr/` altına birlikte kopyalanır; kanonik becerisi `kategori-yonetimi`'dir.

| Kategori | Varsayılan | MCP sunucuları | Beceri desenleri | CLI / not |
| --- | --- | --- | --- | --- |
| video | pasif | — | hyperframes, hyperframes-cli, hyperframes-registry, hyperframes-studio, media-use, brag, brag-slim, anything2explainer, img2threejs, lemo-opuscar, remotion-to-hyperframes, teardown | hyperframes, remotion, OpenMontage paylaşımlı kurulu; pasifken çağrılmaz |
| tersine-muhendislik | pasif | craft-anything | leanrea, replica-*, reverse-any-video | craft-anything CLI paylaşımlı; MCP yalnız yapılandırılmış platformda açılır |
| seo | pasif | geo-mcp, geo-optimizer, mcp-gsc | geo-optimizer, seo-expert | Agent-Reach ve open-seo paylaşımlı |
| oyun | pasif | — | audio-design, bevy-*, camera-systems, card-game, defold-*, dialogue-systems, ebitengine-*, fps-shooter, game-*, gamedev-*, godot-*, input-systems, level-design, love2d-*, phaser-*, physics-tuning, pixijs-*, platformer, procedural-gen, puzzle, pygame-*, roblox-*, roguelike, rpg, save-systems, shader-programming, survival-crafting, threejs-*, tower-defense, unity-*, unreal-*, visual-novel | oyun motorları proje içi; beceri paketi 74 beceri |
| gorsel-3b | pasif | inkscape, blender | — | Inkscape ve Blender uygulamaları |
| ofis | aktif | docling, officecli | — | Ofis grubu; kapatılabilir |
| cekirdek | aktif | context7, serena, context-mode, chrome-devtools, yerel-araclar | kategori-yonetimi | Kapatılamaz |

## Durum ve kalıcılık

- Durum kaynağı `~/.agents/kategori-durum.json`: her kategori için `durum` (`aktif`/`pasif`), `guncelleme` ve son işlemde taşınan beceri/MCP sayısı.
- MCP kapalılığı platform sözlüğüne göre yazılır: ZCode/OpenCode `enabled: false`, Antigravity `disabled: true`, DSH bloğu yorum satırı. Açma tersini uygular; DSH'de blok yorumdan çıkarılır.
- Beceri taşıma tek kopyadır: pasif kategori becerileri `~/.agents/skills-packs/<kategori>/` altında durur; açınca kanonik `~/.agents/skills` köküne taşınır. WorkBuddy bağlantısı açıkken kurulur, pasifken kaldırılır. Gerçek kopya oluşturulmaz.
- MCP değişikliği ajan yeniden başlatılınca yüklenir; beceri ve durum değişikliği anında geçerlidir. Kapatma da aynı yolu izler.
- Pasif kategorinin CLI aracı kurulu kalır (paylaşımlı ikili); kategori becerisi ve MCP yüzeyi olmadığı için ajan onu kendiliğinden kullanmaz. Açmadan çağrılmaz.
- Kategori birden çok platformda aynı anda uygulanır; bir platformda MCP sunucusu yoksa yalnız beceri tarafı uygulanır ve bu durum raporda görünür.

## Kategori üyeleri ve envanter

Kategori üyeleri envanter satırlarıyla eşleşir: video 43, 45-48, 50-51, 54; tersine mühendislik 15, 17, 69; SEO 62-66; oyun 6; görsel/3B 35, 52; ofis 56-57; kategori yönetimi 70. Envanter satırındaki `Konum` değeri değişmez; kategori yalnız etkin/pasif durumunu yönetir.
