---
id: 202612060729-surekli-aktif-ve-proje-dizini
baslik: "Sürekli aktif 01 kümesi, 02 proje bazlı dizin, 05 dokümantasyon ve kategori/pasif kaldırımı"
tarih: 2026-12-06T07:29:00+03:00
durum: aktif
tur: mimari
kaynak: "kullanıcı talimatı"
kod: ["README.md","KURULUM.md","platformlar.md","01-yuklenecekler/linkler.md","01-yuklenecekler/envanter.md","02-proje-yuklenecekler/linkler.md","04-alternatifler/linkler.md","araclar/dogrula.mjs","araclar/llms-uret.mjs","araclar/skills-yukle.mjs"]
---

# Sürekli aktif 01 kümesi, 02 proje bazlı dizin, 05 dokümantasyon ve kategori/pasif kaldırımı

**Sorun:** Kullanıcı; `be-ambitious`, `plannotator` ve `strix` araçlarının `04-alternatifler/` havuzuna taşınıp bilgisayardan/ajanlardan tamamen kaldırılmasını, `01-yuklenecekler/` altında kalan 28 kaynağın tüm ajanlarda sürekli aktif tutulmasını, proje bazlı 15 aracın yeni `02-proje-yuklenecekler/` dizinine alınmasını, `02-dokumantasyon/` dizininin `05-dokumantasyon/` olarak yeniden numaralanmasını ve aktif/pasif + kategoriye göre etkinleştirme yapısının kaldırılmasını istedi.

**Karar:**
- **Sürekli aktif `01-yuklenecekler/`:** 28 bağlantı (9 MCP sunucusu + CLI ve global beceriler + proje kütüphanesi/kaynak indeksi) tüm kurulu ajanlarda (`ZCode`, `Antigravity`, `OpenCode`, `DeepSeek Harness`, `Qoder`, `WorkBuddy`) sürekli açık/yüklüdür (`enabled: true` / `disabled: false` / yorumsuz). `01` becerileri `~/.agents/skills/` altına alındı (`WorkBuddy` symlink ile bağlı).
- **Proje bazlı `02-proje-yuklenecekler/`:** SEO/GEO, oyun geliştirme, tersine mühendislik ve video/3B üretimine ait 15 depo buraya taşındı; eski `02-dokumantasyon/` dizini `05-dokumantasyon/` oldu. `geo-mcp`, `geo-optimizer`, `mcp-gsc` ve `craft-anything` global ajan MCP yapılandırmalarından kaldırıldı; `skills-yukle.mjs` yalnızca `02` beceri paketleri (`oyun`, `seo-geo`, `tersine-muhendislik`, `video`) için korundu.
- **Kategori sistemi kaldırıldı:** `01-yuklenecekler/kategoriler.md`, `araclar/kategori.mjs`, `araclar/kategori/SKILL.md`, `araclar/platform-varsayilanlari.mjs` ve ilgili testler silindi; yerel `~/.agents/agents-tr/` ve `~/.agents/kategori-durum.json` kalıntıları temizlendi. Eski `202612030913-gorev-araclari-kapali` kararı kapatıldı.
- **`04-alternatifler/` ve PC temizliği:** `be-ambitious`, `plannotator` ve `strix` alternatifler listesine alınıp tüm yerel kurulumlardan, hook/komut dosyalarından ve paketlerden silindi.
- **Güncel sürümler ve DSH/Qoder `context-mode`:** `context7-mcp` 4.9.5, `context-mode` 2.2.7, `open-code-review` 1.14.9, `impeccable` 4.13.2, `hyperframes` 0.10.15 güncellendi. `context-mode@2.2.7` `--agent` yokluğunda `NO_PROJECT` verdiği için DSH ve Qoder'de `cwd` çözümlemesi sağlayan `--agent codex` ile yapılandırıldı.

**Alternatifler:** `02` araçları için kategori aç/kapa yapısını korumak (kullanıcı kararıyla elendi) ve DSH'de `--agent` geçmemek (`context-mode@2.2.7` `ctx_execute` çağrısında `NO_PROJECT` hatası nedeniyle reddedildi).

- **Kurulum/güncelleme kapsamı netleştirmesi:** `02-proje-yuklenecekler/` (tıpkı `03`/`04`/`05` gibi) yalnızca kullanıcı içindir; depoyu kurarken veya güncellerken ajan bu dizine bakmaz, açmaz ve kurmaz, yalnız kullanıcı buradan bağlantı seçip ayrıca komut verirse projeye kurar.

**Risk ve geri alma:** Commit + release tag geri alınabilir (`git revert`); yerel MCP/beceri yedekleri en yeni 2 kuşak olarak `~/.agents/yedek/` ve `~/.*/` yedek dosyalarında korunmuştur.
