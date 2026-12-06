---
description: "Pasif MCP kategorileri: video, tersine mühendislik, SEO, oyun, ofis, tarayıcı, bağlam ve kod görev; aç/kapat komutları, kalıcı durum, beceri paketlerinin depoya yüklenmesi ve platform yapılandırma etkisi."
version: "v202612060404"
---

# Araç Kategorileri

Kategori, birden çok MCP sunucusunu tek komutla açıp kapatmaya yarar. Beceri yükleme ayrıdır: paketler `~/.agents/skills-packs/<paket>/` altında durur ve `skills-yukle.mjs` ile yalnız çalışılan deponun `.agents/skills` dizinine kopyalanır. Varsayılan olarak kategori pasiftir: MCP girdileri kapalı yazılır. Kullanıcı "tarayıcıyı aç" dediğinde ilgili kategori açılır; durum platform yapılandırmalarına ve `~/.agents/kategori-durum.json` dosyasına yazılır, ajan yeniden başlatıldığında da açık kalır. "Pasife al" dendiğinde tersi uygulanır.

Komut: `node ~/.agents/agents-tr/kategori.mjs durum | ac <kategori> | kapat <kategori> | varsayilan`; beceri: `node ~/.agents/agents-tr/skills-yukle.mjs liste | durum | yukle <paket> | kaldir <paket> | temizle`. `--dry-run` değişiklik yapmadan planı, `--json` makine okunur çıktı verir. Betikler ve bu belge `~/.agents/agents-tr/` altına birlikte kopyalanır; kanonik becerisi `kategori-yonetimi`'dir.

| Kategori | Varsayılan | MCP sunucuları | Beceri | CLI / not |
| --- | --- | --- | --- | --- |
| video | pasif | inkscape, blender | — | Beceri paketi: video. Video üretim ve uygulama araçları; hyperframes/remotion altyapısı global kuruludur |
| tersine-muhendislik | pasif | craft-anything | — | Beceri paketi: tersine-muhendislik. craft-anything CLI paylaşımlı; MCP yalnız yapılandırılmış platformda açılır |
| seo-geo | pasif | geo-mcp, geo-optimizer, mcp-gsc | — | Beceri paketi: seo-geo. SEO ve GEO; Agent-Reach paylaşımlı |
| oyun | pasif | — | — | Beceri paketi: oyun (74 beceri); oyun motorları proje içi |
| ofis | pasif | docling, officecli | — | Ofis grubu görev anında açılır; beceri paketi ikinci turda |
| tarayici | pasif | chrome-devtools | — | Tarayıcı görevi; Chrome DevTools MCP; kişisel Chrome'a dokunulmaz |
| baglam | pasif | context-mode | — | Büyük dış çıktı; context-mode hook'suz |
| cekirdek | aktif | context7, yerel-araclar | — | Kapatılamaz; çekirdek MCP'ler; sürekli açık beceriler global çekirdek kökte |
| kod-gorev | pasif | serena | — | Sembol/LSP işi (tanıma gitme, çağıranları bulma, güvenli yeniden adlandırma) geldiğinde açılır ve serena kullanılır; varsayılan çağrı hedefi değildir |

## Durum ve kalıcılık

- Durum kaynağı `~/.agents/kategori-durum.json`: her kategori için `durum` (`aktif`/`pasif`), `guncelleme` ve son işlemdeki MCP sayısı.
- MCP kapalılığı platform sözlüğüne göre yazılır: ZCode/OpenCode `enabled: false`, Antigravity `disabled: true`, DSH bloğu yorum satırı. Açma tersini uygular; DSH'de blok yorumdan çıkarılır. ZCode'da `context7` eklenti pazarından gelir; MCP girdisi olmadığı için `durum` bu platformda `yok` yazar, işlev eklentiyle açıktır.
- Tam şema gönderen platformda (DSH 0.1.2-rc.1) varsayılan set ortak paydadır: `context7` + `yerel-araclar`; diğer sunucular görev anında `ac` ile açılır. Şemayı erteleyen platformlarda kategori varsayılanı geçerlidir.
- Beceri paketleri `~/.agents/skills-packs/<paket>/` altında durur; `skills-yukle.mjs` seçilen paketi yalnız çalışılan deponun `.agents/skills` dizinine kopyalar. Kategori komutu beceri taşımaz; WorkBuddy bağlantısı kullanılmaz.
- Antigravity'de `context-mode` sunucusu 2.2.4 sürümünde desteklenmez; `baglam` kategorisi bu platformda sunucuyu açmaz, kapalı tutar.
- MCP değişikliği ajan yeniden başlatılınca yüklenir; beceri ve durum değişikliği anında geçerlidir.
- Pasif kategorinin CLI aracı kurulu kalır (paylaşımlı ikili); MCP yüzeyi açılmadan çağrılmaz.
- Sembol/LSP işi (tanıma gitme, çağıranları bulma, güvenli yeniden adlandırma) geldiğinde `ac kod-gorev` çalıştırılır; serena pasif kategoride çağrılmaz.
- Kategori birden çok platformda aynı anda uygulanır; bir platformda MCP sunucusu yoksa o platform atlanır ve durum raporda görünür.

## Beceri Paketleri

Beceriler global etkin kökte değil paketlerde durur. `skills-yukle.mjs` seçilen paketi yalnız çalışılan deponun `.agents/skills` dizinine kopyalar; global kökte yalnız iki çekirdek beceri kalır: `kategori-yonetimi`, `agents-tr-kaynaklar`. Antigravity/agy'nin yerleşik ve eklenti becerileri bu paketlerin dışındadır; platform varsayılanı olarak kalır.

| Paket | Kapsam | Yükleme |
| --- | --- | --- |
| yazilim | Matt Pocock akışı, TDD, kod inceleme, planlama, doküman, hata ayıklama | `skills-yukle yukle yazilim` |
| tasarim | UI/animasyon, mobil, web performansı ve tasarım becerileri | `skills-yukle yukle tasarim` |
| metin | Türkçe/İngilizce metin temizliği ve yazım | `skills-yukle yukle metin` |
| ofis | Obsidian, fatura/teklif, sunum, medya | `skills-yukle yukle ofis` |
| guvenlik | Strix/VibeSec güvenlik testleri | `skills-yukle yukle guvenlik` |
| sp | SP GROUP mimari, dizayn ve tedarik | `skills-yukle yukle sp` |
| oyun | oyun geliştirme ve yayın | `skills-yukle yukle oyun` |
| video | HyperFrames/Remotion üretim ve kurgu | `skills-yukle yukle video` |
| tersine-muhendislik | tersine mühendislik ve replika | `skills-yukle yukle tersine-muhendislik` |
| seo-geo | SEO/GEO | `skills-yukle yukle seo-geo` |
| tarayici | chrome-devtools becerileri | `skills-yukle yukle tarayici` |
| ripwire | ripwire beceri seti | `skills-yukle yukle ripwire` |

## Kategori üyeleri ve envanter

Kategori MCP üyeleri envanter satırlarıyla eşleşir: video 35, 52; tersine mühendislik 69; SEO-GEO 64-65; ofis 56-57; tarayıcı 19; bağlam 20; kod görev 2; çekirdek 1, 67. Beceri paketleri envanter satırlarından bağımsızdır; `skills-yukle` paket dizinini kullanır. Envanter satırındaki `Konum` değeri değişmez; kategori yalnız MCP'lerin etkin/pasif durumunu yönetir.
