---
description: "3B modelleme, sahne düzenleme ve karakter üretimi proje kataloğu. Bu dizin yalnız açık taleple projeye kurulur; bölüm linkini yapıştırıp "bunu kur" demek yalnız bu bölümü kurar."
version: "v202701020417"
---

# 11. 3B Modelleme ve Düzenleme

> **Bu bölümü projeye kur:** [README.md](../README.md#2-proje-bölümü-03-0516) tek proje istemine bölüm numarası `11` ve seçim (`hepsi` ya da ad listesi) ile verilir; istem katalog → paket sırasını, dışlanan gerekçelerini ve durdurma kuralını taşır.
> Sade bağlantı listesi: [linkler.md](linkler.md) · Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

Çıktısı 3B model/CAD dosyası ya da düzenlenebilir 3B sahne/karakter olan araçlar bu bölümde toplanır; Three.js kodu, etkileşimli mekanik simülasyon ve 3B animasyon/film [16-ucboyut-web-ve-simulasyon](../16-ucboyut-web-ve-simulasyon/README.md) bölümündedir.

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) | CLI / MCP / kütüphane / skill | proje | Ajanlar için saf Rust başsız 3B modelleme motoru; başsız Blender'a bağımsız alternatif: B-rep, manifold CSG, bevel/shell/subdivision, deklaratif pipe dili; GLB, OBJ, STL, STEP ve 3MF dışa aktarım, GPU'suz PNG render ve SVG plan. **Sınır:** Node (npx/npm) veya Rust/Cargo; GPL-3.0-or-later; GPU gerekmez. | node-proje + skill-paketi | `.agents/skills/sculta/SKILL.md` · `npx --no-install sculta-3d --version` |
| [ahujasid/mcp-for-blender](https://github.com/ahujasid/mcp-for-blender) | MCP / eklenti | proje+makine | Seçilen LLM ile Blender 3B sahnesini kurma ve düzenleme; eskiden `blender-mcp`, PyPI paketi `mcp-for-blender`. **Sınır:** GPL-3.0; Blender kurulu ve eklenti Blender içinde etkin; resmî Blender Foundation ürünü değil. | makine (Blender eklentisi) + python-mcp | Proje MCP `tools/list` yanıtı · Blender içinde eklenti paneli görünür |
| [azakhary/humanoit](https://github.com/azakhary/humanoit) | editör / MCP / skill | proje+makine | Açık kaynak 3B karakter editörü: gövde ve yüz şekillendirme, tel tabanlı saç bakımı, giysi tasarımı ve animasyon; GLB/OBJ dışa aktarım; yerel MCP ile eşleşen editörü ajan yönetir (12 `humanoit-*` becerisi ve `humanoit` MCP becerisi). **Sınır:** kod MIT, üçüncü taraf varlıkların kendi şartları; Node.js 22.12+, masaüstü Chrome/Edge; editör makinede klon + `npm ci` + `npm run setup:local` + `npm run dev` ile açılır (`localhost:5848`), ilk kullanımda yaklaşık 83 MB karakter verisi indirir ve yayıncı şartlarını kabul ettirir; MCP eşleştirmesi makinedeki klonun mutlak yolunu ve kullanıcıdan gelen tek seferlik kodu ister, kod kaydedilmez. | makine (editör ve MCP eşleştirme) + skill-paketi (uc-boyut) | `.agents/skills/humanoit/SKILL.md` ve 12 `humanoit-*` becerisi · tarayıcıda `localhost:5848` · eşleştirme sonrası MCP `tools/list` |
