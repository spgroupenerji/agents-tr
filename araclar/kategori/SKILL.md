---
name: kategori-yonetimi
version: "v202612060340"
description: "MCP kategorilerini açıp kapatır ve beceri paketlerini depoya yükler: video, tersine-muhendislik, seo-geo, oyun, ofis, tarayici, baglam, kod-gorev. Kullanıcı 'tarayıcıyı aç' derse `kategori.mjs ac tarayici`, 'oyun becerilerini yükle' derse `skills-yukle.mjs yukle oyun` çalıştır. MCP değişikliği için ajan yeniden başlatılır; beceri yükleme anında geçerlidir. Sembol/LSP işi geldiğinde önce kod-gorev kategorisini aç."
---

# Kategori ve Beceri Yönetimi

Kategoriler pasif MCP sunucularını tek komutla açar/kapatır. Beceri paketleri ayrıdır: `~/.agents/skills-packs/<paket>/` altında durur ve `skills-yukle.mjs` yalnız çalışılan deponun `.agents/skills` dizinine kopyalar. MCP durumu platform yapılandırmalarına ve `~/.agents/kategori-durum.json` dosyasına yazılır.

## Komutlar

- `node ~/.agents/agents-tr/kategori.mjs durum` — kategori ve MCP durumları.
- `node ~/.agents/agents-tr/kategori.mjs ac <kategori>` — pasif MCP kategorisini açar.
- `node ~/.agents/agents-tr/kategori.mjs kapat <kategori>` — kategoriyi kapatır.
- `node ~/.agents/agents-tr/kategori.mjs varsayilan` — yalnız çekirdeği açık, diğer kategorileri pasif yazar.
- `node ~/.agents/agents-tr/skills-yukle.mjs liste` — kullanılabilir beceri paketleri.
- `node ~/.agents/agents-tr/skills-yukle.mjs durum` — bu depoda yüklü paketler.
- `node ~/.agents/agents-tr/skills-yukle.mjs yukle <paket>` — paketi `<repo>/.agents/skills` içine kopyalar.
- `node ~/.agents/agents-tr/skills-yukle.mjs kaldir <paket>` — yalnız bu paketin yüklediği becerileri siler.
- `--dry-run` planı gösterir, `--json` makine okunur çıktı verir.

## Kategoriler

| Kategori | Varsayılan | MCP sunucuları | Beceri paketi |
| --- | --- | --- | --- |
| video | pasif | inkscape, blender | video |
| tersine-muhendislik | pasif | craft-anything | tersine-muhendislik |
| seo-geo | pasif | geo-mcp, geo-optimizer, mcp-gsc | seo-geo |
| oyun | pasif | — | oyun |
| ofis | pasif | docling, officecli | — |
| tarayici | pasif | chrome-devtools | — |
| baglam | pasif | context-mode | — |
| cekirdek | aktif | context7, yerel-araclar | — |
| kod-gorev | pasif | serena | — |

Çekirdek beceriler `kategori-yonetimi` ve `agents-tr-kaynaklar`; diğerleri paketlerdedir. ZCode'da `context7` eklenti pazarından gelir; `kategori.mjs durum` bu platformda `yok` yazabilir.

## Kurallar

- Kullanıcı "tarayıcıyı aç" derse `ac tarayici`, "ofis araçlarını aç" derse `ac ofis`, "oyun becerilerini yükle" derse `skills-yukle yukle oyun` çalıştır; kategori adını kullanıcının söylediği alandan eşle.
- Pasif kategorinin MCP sunucusu çağrılmaz; önce kategori açılır.
- Sembol/LSP işi (tanıma gitme, çağıranları bulma, güvenli yeniden adlandırma) geldiğinde `ac kod-gorev` çalıştır ve serena'yı kullan; kategori açılmadan serena çağrılmaz.
- MCP değişikliği ajan yeniden başlatılınca yüklenir; beceri yükleme ve durum değişikliği anında geçerlidir. Kullanıcıya yeniden başlatma gereğini söyle.
- Beceri paketi hedefi her zaman çalışılan deponun git kökündeki `.agents/skills` dizinidir; `tr-yukleme.json` manifesti hangi paketin hangi becerileri yüklediğini tutar. Yönetilmeyen mevcut beceri ezilmez. Yükleme yeni oturumda okunur; `disable-model-invocation: true` taşıyan beceriler model listesinde görünmez, kullanıcı komutu olarak çalışır.
- Çekirdek kategori kapatılmaz; ofis ve diğerleri kapatılabilir.
- Kategori tanımı ve üyeleri `~/.agents/agents-tr/kategoriler.md` dosyasındadır; envanter satır numaralarıyla eşleşir.
