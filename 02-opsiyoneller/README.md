---
description: "Global kurulumda üç seçenekle (hepsini kur / hiçbirini kurma / seçimli kur) sunulan opsiyonel MCP, CLI, kütüphane ve beceri paketleri; proje bazlı değildir."
version: "v202612280113"
---

# 02. Opsiyonel Paketler

> Sade bağlantı listesi: [linkler.md](linkler.md) · Envanter: [envanter.md](envanter.md)

Bu bölümdeki paketler çekirdek kapsamda değildir ve projeye kurulmaz. Global kurulum planında tek soruyla **üç seçenek** sunulur: **hepsini kur**, **hiçbirini kurma**, **seçimli kur** (numarayla ya da adla seçilenler). Seçilen satırlar çekirdek satırlarla aynı kuralla **global** kurulur (MCP/CLI/beceri sürekli etkin; kütüphane genel npm paketi olarak kurulur ve doğrulanır); seçilmeyen satır **hiç kurulmaz** ve rapora `atlandı (opsiyonel)` yazılır. Seçim yoksa varsayılan **hiçbiridir**.

Kurulum yeri global ortamdır; proje grupları gibi projeye kurulmaz. Obsidian ajan hafızası kancası/kuralı [03-obsidian](../03-obsidian/README.md) proje grubundadır; `obsidian-skills` (4 seçili beceri) ise bu bölümde global opsiyoneldir. Kurulum ayrıntıları [envanter.md](envanter.md) dosyasındadır; yeni satır eklemeden önce `01-yuklenecekler/README.md` içindeki katalog ekleme denetimi (kurulabilirlik + dış servis/API anahtarı) aynen uygulanır.

## Paketler

- https://github.com/iOfficeAI/OfficeCLI - Word, Excel ve PowerPoint belgelerini tek ikiliyle okuyup düzenleyen, HTML/PNG render ile görsel denetim döngüsünü kapatan Apache-2.0 CLI/MCP (1.0.166).
- https://github.com/docling-project/docling-mcp - PDF, taranmış belge ve karmaşık tabloları yerel OCR ile yapılandırılmış Markdown'a çeviren MCP sunucusu (3.5.1, MIT); büyük belgelerde anchor-first okuma (özet → arama → tek öğe) tercih edilir.
- https://github.com/spgroupenerji/skills - SP GROUP ajan yeteneklerinin reposu; mimari, tasarım, görsel tedarik, fatura/teklif ve medya becerilerini içerir.
- https://github.com/meodai/poline - Renk paleti üreteci mikro-kütüphane (MIT, TypeScript, 0.13.1): HSL renklerini kartezyen uzayda polar koordinatlarla enterpole eder; çapa renkleri ve nokta sayısıyla palet üretir, çapa ekleme/güncelleme, daire kırpma ve CSS çıktısı sunar. Paket CLI içermez; `npm i -g poline@<sürüm>` ile genel npm modüllerine kurulur ve genel `node_modules/poline` üzerinden içe aktarılır.
- https://github.com/obsidianmd/obsidian-skills - Obsidian beceri paketinin seçili dört becerisi (`obsidian-cli`, `obsidian-markdown`, `obsidian-bases`, `json-canvas`; MIT, 1.2.4): manuel *"Obsidian'a kaydet"* oturumlarında ve `.md`/`.base`/`.canvas` düzenlemelerinde kullanılır. `defuddle` (`fastsh fetch`/context-mode çakışması ve ek CLI), `knap` (ek CLI) ve `obsidian-headless` (bulut Sync/Publish) kapsam dışıdır; `obsidian-cli` Obsidian masaüstü uygulaması açıkken çalışır, kapalıyken `obsidian-markdown` ile doğrudan dosya düzenlenir. Kod kararları `Trail learnings`'te kalır; kasa yazımından önce `hafiza/INDEKS.md` okunur. Otomatik bağlam kancası yalnız [03-obsidian](../03-obsidian/README.md) proje grubuyla kurulur.
