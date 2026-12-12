---
description: "3B modelleme ve teknik simülasyon proje kataloğu. Bu dizin yalnız açık taleple projeye kurulur; bölüm linkini yapıştırıp "bunu kur" demek yalnız bu bölümü kurar."
version: "v202612120751"
---

# 07. 3B Modelleme ve Teknik Simülasyon

> **Bu bölümü projeye kur (kopyala-yapıştır):** Ajanına şunu yaz: "Şu bağlantı listesindeki araçları yalnız çalıştığın projeye kur, global kurma, başka bölümleri kurma; katalog/paket kaydı olan satırları kur, katalog.json dislananlar listesindeki satırları gerekçesiyle atla, sınıflandırılmamış satır görürsen kurulumu durdurup bildir: (https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/07-ucboyut-ve-simulasyon/linkler.md)
> Sade bağlantı listesi: [linkler.md](linkler.md). Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

Çıktısı 3B model/CAD dosyası, Three.js 3B nesnesi ya da etkileşimli mekanik simülasyon olanlar.

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) | CLI / MCP / kütüphane / skill | proje | Ajanlar için saf Rust başsız 3B modelleme motoru; başsız Blender'a bağımsız alternatif: B-rep, manifold CSG, bevel/shell/subdivision, deklaratif pipe dili; GLB, OBJ, STL, STEP ve 3MF dışa aktarım, GPU'suz PNG render ve SVG plan. **Sınır:** Node (npx/npm) veya Rust/Cargo; GPL-3.0-or-later; GPU gerekmez. | node-proje + skill-paketi | `.agents/skills/sculta/SKILL.md` · `npx --no-install sculta-3d --version` |
| [ahujasid/mcp-for-blender](https://github.com/ahujasid/mcp-for-blender) | MCP / eklenti | proje+makine | Seçilen LLM ile Blender 3B sahnesini kurma ve düzenleme; eskiden `blender-mcp`, PyPI paketi `mcp-for-blender`. **Sınır:** GPL-3.0; Blender kurulu ve eklenti Blender içinde etkin; resmî Blender Foundation ürünü değil. | makine (Blender eklentisi) + python-mcp | Proje MCP `tools/list` yanıtı · Blender içinde eklenti paneli görünür |
| [img2threejs/img2threejs](https://github.com/img2threejs/img2threejs) | skill | proje | Referans görselden animasyona hazır prosedürel Three.js kodu üretir. **Sınır:** Node; npm paketi; ağ. | skill-paketi (uc-boyut) | `.agents/skills/img2threejs/SKILL.md` |
| [elvarofficial/teardown](https://github.com/elvarofficial/teardown) | skill | proje | Makineleri sökülebilir 3B simülatöre ve videoya çevirir. **Sınır:** Node 20+, FFmpeg, Python 3, Playwright chromium (yalnız kendi izole profiliyle; kişisel profil kullanılmaz); ağ. | skill-paketi (uc-boyut) + node-proje | `.agents/skills/teardown/SKILL.md` ve `sims/` · `node sims/build.mjs v8-live` |
