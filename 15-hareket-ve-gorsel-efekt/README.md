---
description: "Ön yüz hareketi ve görsel efekt proje kataloğu. Canlı web arayüzü ve kod tabanlı video projelerinin ortak hareket ve efekt katmanıdır; bu dizin yalnız açık taleple projeye kurulur."
version: "v202701020417"
---

# 15. Hareket ve Görsel Efekt

> **Bu bölümü projeye kur:** [README.md](../README.md#2-proje-bölümü-03-0516) tek proje istemine bölüm numarası `15` ve seçim (`hepsi` ya da ad listesi) ile verilir; istem katalog → paket sırasını, dışlanan gerekçelerini ve durdurma kuralını taşır.
> Sade bağlantı listesi: [linkler.md](linkler.md) · Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

Canlı web arayüzü ve kod tabanlı video projelerinde ortak hareket ve görsel efekt katmanı: animasyon kütüphanesi ve GPU/canvas efektleri. Web arayüzü projeleri 08 + 09 + 15, kod tabanlı video projeleri 09 + 10 + 15 kurar; araçlar bölümlere kopyalanmaz.

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [motiondivision/motion](https://github.com/motiondivision/motion) | kütüphane | proje | React, Vue ve JavaScript için gesture, yay, layout geçişi ve scroll bağlantılı animasyon kütüphanesi (eski adı Framer Motion); canlı web arayüzü ve kod tabanlı video kompozisyonlarında ortak hareket katmanı. **Sınır:** proje bağımlılığı; sürüm upstream; telemetri: doğrulanmalı. | proje-kur (katalog) | `package.json` bağımlılığında `motion` · `npm ls motion` |
| [DavidHDev/canvas-ui](https://github.com/DavidHDev/canvas-ui) | kütüphane | proje | Canlı DOM'u canvas dokusuna çeviren ve GPU üzerinde çalışan 38 bileşenlik framework-agnostik görsel efekt kütüphanesi (React, Vue, Svelte, Solid, Preact, vanilla; WebGL/WebGPU); canlı arayüzde ve kodla üretilen video sahnelerinde kullanılabilir. **Sınır:** MIT + Commons Clause 1.0 — kendi projelerinde ticari kullanım serbest, bileşenlerin kendisini satmak/lisanslamak/yeniden dağıtmak yasak; shadcn kayıt defteri kaynağı `components/canvasui/` altına kopyalar (npm paketi yok, bileşen sürümü registry'den gelir); Live HTML efektleri Chrome 157+ HTML-in-canvas ister, diğer tarayıcılarda geri düşer; WebGPU derlemesi Chrome/Edge 113+, Safari 26+, Firefox 141+ ister; nesne efektleri `three` ister. Katalogda `dislananlar` içindedir (shadcn registry kopyalama; sürümlü paket ve proje-kur adımı yok); elle kurulur. | elle kurulum | `npx shadcn@<sürüm> init` ardından `npx shadcn@<sürüm> add @canvas-ui/liquid-react`; `components/canvasui/` altında seçilen bileşen dosyası oluşur · proje derlenir |
