---
description: "Opsiyonel paket envanteri: global kurulumda üç seçenekle sunulan MCP, CLI, kütüphane ve beceri satırları; kurulum yöntemi, doğrulama ve kapsam."
version: "v202701020510"
---

# Opsiyonel Paket Envanteri

Bu tablo, global kurulum protokolü tarafından icra edilir. Kurulum planında kullanıcıya tek soruyla üç seçenek sunulur: **hepsini kur**, **hiçbirini kurma**, **seçimli kur**. Seçilen satırlar çekirdek satırlarla aynı kuralla global kurulur; seçilmeyen satır hiç kurulmaz ve rapora `atlandı (opsiyonel)` yazılır. Seçim yoksa varsayılan hiçbiridir. Kurulum sütunundaki komutlar tarihli doğrulanmış örnektir; bağlayıcı olan `Kapsam`, `Yöntem`, `Konum` ve `Doğrulama` sütunlarıdır. Sürüm ve tam komut kurulum anında resmî kaynaktan çözülür; yüzen `@latest`, sürümsüz `npx -y`/`uvx` ve sürümsüz `git+` adresi kullanılmaz. Açıklamalı liste: [README.md](README.md) · Sade bağlantılar: [linkler.md](linkler.md).

| # | Araç | Bağlantı | Tür | Yöntem | Konum | Kurulum | Doğrulama | Kapsam |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 8 | SP GROUP skills | https://github.com/spgroupenerji/skills | skill | skill-git | paylaşımlı | `git clone --depth 1 --branch <sürüm> https://github.com/spgroupenerji/skills` + kökteki tüm beceri klasörlerini (`SKILL.md` taşıyan dizinler; 2027-01-02, `e404919`: 8 beceri — `sp-dizayn-uygulama`, `sp-google-web-ai`, `sp-gorsel-tedarik`, `sp-kod-dizin-yapisi`, `sp-kutuphane-ara`, `sp-php-spa-donusumu`, `sp-video-tedarik`, `sp-zen-dizayn`) `~/.agents/skills/` altına kopyala; güncellemede yeni sürümde bulunmayan beceri dizinleri kaldırılır. **Seçilirse global ve sürekli etkin.** | `~/.agents/skills/` içinde repodaki her beceri için `SKILL.md`; örn. `sp-zen-dizayn/SKILL.md` | opsiyonel |
| 57 | OfficeCLI | https://github.com/iOfficeAI/OfficeCLI | MCP | npm-global,mcp-local | paylaşımlı | `npm install -g @officecli/officecli@<sürüm>` · macOS: `brew install officecli` · MCP girdisi `{command: <officecli mutlak yolu>, args: [mcp]}`. **Seçilirse doğrulanan platformlarda etkin.** | `officecli --version` (1.0.166) · MCP listesinde `officecli` açık · docx/xlsx/pptx okuma/düzenleme çalışır | opsiyonel |
| 56 | Docling MCP | https://github.com/docling-project/docling-mcp | MCP | uv-tool,mcp-local | paylaşımlı | `uv tool install "docling-mcp[local]==<sürüm>" --with onnxruntime` · MCP girdisi `{command: <docling-mcp-server mutlak yolu>, args: [--transport, stdio], env: {DOCLING_MCP_CONVERSION_MODE: local, DOCLING_MCP_OCR_ENGINE: rapidocr, DOCLING_MCP_OCR_LANG: "iso:tr,iso:en", DOCLING_MCP_DO_TABLE_STRUCTURE: "true", HF_HUB_DISABLE_TELEMETRY: "1", DO_NOT_TRACK: "1"}}`; MCP zaman aşımı tarif tablosundan (`araclar/mcp-tarifleri.mjs` `ZAMAN_ASIMI_SN`). **Seçilirse doğrulanan platformlarda etkin.** | `uv tool list` `docling-mcp 3.5.1` · MCP listesinde `docling` açık (21 araç) · anchor-first okuma çalışır | opsiyonel |
| 72 | poline | https://github.com/meodai/poline | kütüphane | npm-global | paylaşımlı | Sürümlü: `npm i -g poline@<sürüm>` (paket CLI içermez; genel kurulumda `%APPDATA%\npm\node_modules\poline` altına kurulur, genel `node_modules/poline` üzerinden `import { Poline } from 'poline'` ya da CJS `require` ile kullanılır). **Seçilirse genel npm paketi olarak kurulur ve doğrulanır.** | `npm ls -g --depth=0 poline` (0.13.1) · genel `node_modules/poline` içe aktarımı `Poline` sınıfını döndürür (`colorsCSS` 0.13.1'de dışa aktarılmıyor) · MIT · TypeScript | opsiyonel |
| 73 | Obsidian skills | https://github.com/obsidianmd/obsidian-skills | skill | skill-git | paylaşımlı | `git clone --depth 1 --branch <sürüm> https://github.com/obsidianmd/obsidian-skills` + `plugins/obsidian/skills/` içinden dört beceriyi (`obsidian-cli`, `obsidian-markdown`, `obsidian-bases`, `json-canvas`) `~/.agents/skills/` altına kopyala (`defuddle`, `knap`, `obsidian-headless` kapsam dışı; `agents-tr sync --opsiyoneller-ekle obsidian-skills` mevcut opsiyonelleri korur). **Seçilirse global ve sürekli etkin;** kod kararları Trail learnings'te kalır. | `~/.agents/skills/` içinde `obsidian-cli`, `obsidian-markdown`, `obsidian-bases`, `json-canvas` için `SKILL.md` (1.2.4, MIT) · `obsidian vaults` (uygulama açıksa) | opsiyonel |

## Opsiyonel postinstall ve ayak izi notları

| Paket | postinstall | Ayak izi | Not |
| --- | --- | --- | --- |
| `@officecli/officecli` | Kurulum betiği var (ön indirme); çalışmazsa resmî shim ilk çalıştırmada indirir, sonuç aynı | Ölçülmedi (2026-12-19) | Betik izni gerekmez |
| `docling-mcp` | Yok (uv tool kurulumu) | `%APPDATA%\uv\tools\docling-mcp` 1,3 GB | Soğuk başlangıç 30,8 sn (2026-12-19); girdi zaman aşımı tarif tablosundan (`araclar/mcp-tarifleri.mjs` `ZAMAN_ASIMI_SN`); kurulumda bir kez ısıtılır |

Docling doğrulaması (2026-11-18, CPU): 15 sayfalık çift sütunlu arXiv PDF'i 95 sn'de 49.393 karakter Markdown ve ~6,8 KB anchor ağacı üretti; 1 sayfalık taranmış fatura 26,5 sn'de OCR ile okundu.

## Yedek Yöntemler

| Araç | Birincil (resmî öneri) | Yedek | Kanal |
| --- | --- | --- | --- |
| Docling | `uv tool install "docling-mcp[local]==<sürüm>" --with onnxruntime` | `uv tool install docling==<sürüm>` CLI | PyPI |
| OfficeCLI | `npm i -g @officecli/officecli@<sürüm>` | `brew install officecli` (macOS) | npm / brew |

Yedek yöntem yalnız ilgili satır seçildiğinde uygulanır.
