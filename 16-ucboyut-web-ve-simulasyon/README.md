---
description: "3B web, simülasyon ve görselleştirme proje kataloğu. Bu dizin yalnız açık taleple projeye kurulur; bölüm linkini yapıştırıp "bunu kur" demek yalnız bu bölümü kurar."
version: "v202701020417"
---

# 16. 3B Web ve Simülasyon

> **Bu bölümü projeye kur:** [README.md](../README.md#2-proje-bölümü-03-0516) tek proje istemine bölüm numarası `16` ve seçim (`hepsi` ya da ad listesi) ile verilir; istem katalog → paket sırasını, dışlanan gerekçelerini ve durdurma kuralını taşır.
> Sade bağlantı listesi: [linkler.md](linkler.md) · Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

Çıktısı Three.js 3B kodu, etkileşimli mekanik simülatör ya da 3B animasyon/film olan araçlar bu bölümde toplanır; model/CAD ve karakter düzenleme [11-ucboyut-modelleme](../11-ucboyut-modelleme/README.md) bölümündedir.

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [img2threejs/img2threejs](https://github.com/img2threejs/img2threejs) | skill | proje | Referans görselden animasyona hazır prosedürel Three.js kodu üretir. **Sınır:** Node; npm paketi; ağ. | skill-paketi (uc-boyut-web) | `.agents/skills/img2threejs/SKILL.md` |
| [elvarofficial/teardown](https://github.com/elvarofficial/teardown) | skill | proje | Makineleri sökülebilir 3B simülatöre ve videoya çevirir. **Sınır:** Node 20+, FFmpeg, Python 3, Playwright chromium (yalnız kendi izole profiliyle; kişisel profil kullanılmaz); ağ. | skill-paketi (uc-boyut-web) + node-proje | `.agents/skills/teardown/SKILL.md` ve `sims/` · `node sims/build.mjs v8-live` |
| [petergpt/cpp-3d-styles](https://github.com/petergpt/cpp-3d-styles) | skill | proje | 630 animasyon stili ve uzun filmler: ajan bir bakış seçer, örnek C++ kodunu yeni sahneye uyarlar, render edip filmi gözden geçirir (`code-to-video-cpp` becerisi). **Sınır:** MIT; beceri yaklaşık 44 MB; arama/ayıklama Python 3.9+ (ek paket yok); render için Bash, C++20 derleyici (`clang++`) ve FFmpeg (`ffprobe` + `libx264`) makine önkoşuludur; 1,1 GB stil kütüphanesi ve filmler isteğe bağlı ayrı indirme; ağ. | proje-kur (katalog) | `.agents/skills/code-to-video-cpp/SKILL.md` · `.agents/skills/code-to-video-cpp/scripts/styles.py` |
