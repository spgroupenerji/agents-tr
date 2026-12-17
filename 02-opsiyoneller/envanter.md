---
description: "Opsiyonel paket envanteri: global kurulumda üç seçenekle sunulan MCP, CLI, kütüphane ve beceri satırları; kurulum yöntemi, doğrulama ve kapsam."
version: "v202612171645"
---

# Opsiyonel Paket Envanteri

Bu tablo, global kurulum protokolü tarafından icra edilir. Kurulum planında kullanıcıya tek soruyla üç seçenek sunulur: **hepsini kur**, **hiçbirini kurma**, **seçimli kur**. Seçilen satırlar çekirdek satırlarla aynı kuralla global kurulur; seçilmeyen satır hiç kurulmaz ve rapora `atlandı (opsiyonel)` yazılır. Seçim yoksa varsayılan hiçbiridir. Kurulum sütunundaki komutlar tarihli doğrulanmış örnektir; bağlayıcı olan `Kapsam`, `Yöntem`, `Konum` ve `Doğrulama` sütunlarıdır. Sürüm ve tam komut kurulum anında resmî kaynaktan çözülür; yüzen `@latest`, sürümsüz `npx -y`/`uvx` ve sürümsüz `git+` adresi kullanılmaz. Açıklamalı liste: [README.md](README.md) · Sade bağlantılar: [linkler.md](linkler.md).

| # | Araç | Bağlantı | Tür | Yöntem | Konum | Kurulum | Doğrulama | Kapsam |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 59 | turkish-anti-ai-skill | https://github.com/yucezerey/turkish-anti-ai-skill | skill | skill-git | paylaşımlı | Sürümlü: `git clone --depth 1 https://github.com/yucezerey/turkish-anti-ai-skill` (commit `2abf2ff`) + `SKILL.md`, `references/`, `scripts/`, `dist/`, `LICENSE`, `README.md` kanonik `~/.agents/skills/turkish-anti-ai-skill` dizinine kopyalanır (MIT). **Seçilirse global ve sürekli etkin.** | `~/.agents/skills/turkish-anti-ai-skill/SKILL.md` · `python -I scripts/detect_tr_ai.py -h` kullanımı yazar | opsiyonel |
| 8 | SP GROUP skills | https://github.com/spgroupenerji/skills | skill | skill-git | paylaşımlı | `git clone --depth 1 https://github.com/spgroupenerji/skills` + kökteki tüm beceri klasörlerini (`SKILL.md` taşıyan dizinler; `sp-*`, `fatura-kutusu`, `teklif-kutusu`, `medya-tamamla`, `prd-yaz` …) `~/.agents/skills/` altına kopyala. **Seçilirse global ve sürekli etkin.** | `~/.agents/skills/` içinde depodaki her beceri için `SKILL.md`; örn. `sp-orkestra/SKILL.md` | opsiyonel |
| 57 | OfficeCLI | https://github.com/iOfficeAI/OfficeCLI | MCP | npm-global,mcp-local | paylaşımlı | `npm install -g @officecli/officecli@<sürüm>` · macOS: `brew install officecli` · MCP girdisi `{command: <officecli mutlak yolu>, args: [mcp]}`. **Seçilirse doğrulanan platformlarda etkin.** | `officecli --version` (1.0.163) · MCP listesinde `officecli` açık · docx/xlsx/pptx okuma/düzenleme çalışır | opsiyonel |
| 56 | Docling MCP | https://github.com/docling-project/docling-mcp | MCP | uv-tool,mcp-local | paylaşımlı | `uv tool install "docling-mcp[local]==<sürüm>" --with onnxruntime` · MCP girdisi `{command: <docling-mcp-server mutlak yolu>, args: [--transport, stdio], env: {DOCLING_MCP_CONVERSION_MODE: local, DOCLING_MCP_OCR_ENGINE: rapidocr, DOCLING_MCP_OCR_LANG: "iso:tr,iso:en", DOCLING_MCP_DO_TABLE_STRUCTURE: "true", HF_HUB_DISABLE_TELEMETRY: "1", DO_NOT_TRACK: "1"}}`. **Seçilirse doğrulanan platformlarda etkin.** | `uv tool list` `docling-mcp 3.5.1` · MCP listesinde `docling` açık (21 araç) · anchor-first okuma çalışır | opsiyonel |
| 72 | poline | https://github.com/meodai/poline | kütüphane | npm-global | paylaşımlı | Sürümlü: `npm i -g poline@<sürüm>` (paket CLI içermez; genel kurulumda `%APPDATA%\npm\node_modules\poline` altına kurulur, genel `node_modules/poline` üzerinden `import { Poline } from 'poline'` ya da CJS `require` ile kullanılır). **Seçilirse genel npm paketi olarak kurulur ve doğrulanır.** | `npm ls -g --depth=0 poline` (0.13.1) · genel `node_modules/poline` içe aktarımı `Poline` sınıfı ve `colorsCSS` dizisi döndürür · MIT · TypeScript | opsiyonel |

## Yedek Yöntemler

| Araç | Birincil (resmî öneri) | Yedek | Kanal |
| --- | --- | --- | --- |
| Docling | `uv tool install "docling-mcp[local]==<sürüm>" --with onnxruntime` | `uv tool install docling==<sürüm>` CLI | PyPI |
| OfficeCLI | `npm i -g @officecli/officecli@<sürüm>` | `brew install officecli` (macOS) | npm / brew |

Yedek yöntem yalnız ilgili satır seçildiğinde uygulanır.
