---
description: "Global kurulumda üç seçenekle (hepsini kur / hiçbirini kurma / seçimli kur) sunulan opsiyonel MCP, CLI, kütüphane ve beceri paketleri; proje bazlı değildir."
version: "v202612171645"
---

# 02. Opsiyonel Paketler

> Sade bağlantı listesi: [linkler.md](linkler.md) · Envanter: [envanter.md](envanter.md)

Bu bölümdeki beş paket çekirdek kapsamda değildir ve projeye kurulmaz. Global kurulum planında tek soruyla **üç seçenek** sunulur: **hepsini kur**, **hiçbirini kurma**, **seçimli kur** (numarayla ya da adla seçilenler). Seçilen satırlar çekirdek satırlarla aynı kuralla **global** kurulur (MCP/CLI/beceri sürekli etkin; kütüphane genel npm paketi olarak kurulur ve doğrulanır); seçilmeyen satır **hiç kurulmaz** ve rapora `atlandı (opsiyonel)` yazılır. Seçim yoksa varsayılan **hiçbiridir**.

Kurulum yeri global ortamdır; proje grupları gibi projeye kurulmaz. Obsidian becerileri ve ajan hafızası bu bölümde değil, [03-obsidian](../03-obsidian/README.md) proje grubundadır. Kurulum ayrıntıları [envanter.md](envanter.md) dosyasındadır; yeni satır eklemeden önce `01-yuklenecekler/README.md` içindeki katalog ekleme denetimi (kurulabilirlik + dış servis/API anahtarı) aynen uygulanır.

## Paketler

- https://github.com/iOfficeAI/OfficeCLI - Word, Excel ve PowerPoint belgelerini tek ikiliyle okuyup düzenleyen, HTML/PNG render ile görsel denetim döngüsünü kapatan Apache-2.0 CLI/MCP (1.0.163).
- https://github.com/docling-project/docling-mcp - PDF, taranmış belge ve karmaşık tabloları yerel OCR ile yapılandırılmış Markdown'a çeviren MCP sunucusu (3.5.1, MIT); büyük belgelerde anchor-first okuma (özet → arama → tek öğe) tercih edilir.
- https://github.com/yucezerey/turkish-anti-ai-skill - Türkçe metindeki yapay zekâ izlerini (translationese, TDK hataları, cümle mimarisi) temizleyen Agent Skill ve humanizer; 3 çalışma modu, 4 referans dosyası ve deterministik Python dedektörü (`scripts/detect_tr_ai.py`), MIT.
- https://github.com/spgroupenerji/skills - SP GROUP ajan yeteneklerinin deposu; mimari, tasarım, görsel tedarik, fatura/teklif ve medya becerilerini içerir.
- https://github.com/meodai/poline - Renk paleti üreteci mikro-kütüphane (MIT, TypeScript, 0.13.1): HSL renklerini kartezyen uzayda polar koordinatlarla enterpole eder; çapa renkleri ve nokta sayısıyla palet üretir, çapa ekleme/güncelleme, daire kırpma ve CSS çıktısı sunar. Paket CLI içermez; `npm i -g poline@<sürüm>` ile genel npm modüllerine kurulur ve genel `node_modules/poline` üzerinden içe aktarılır.
