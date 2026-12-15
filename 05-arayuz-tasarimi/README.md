---
description: "Arayüz tasarımı, stil ve canlı web hareketi proje kataloğu. Bu dizin yalnız açık taleple projeye kurulur; bölüm linkini yapıştırıp "bunu kur" demek yalnız bu bölümü kurar."
version: "v202612150659"
---

# 05. Arayüz Tasarımı, Stil ve Canlı Web Hareketi

> **Bu bölümü projeye kur (kopyala-yapıştır):** [README.md](../README.md#05-arayüz-tasarımı) "05 Arayüz tasarımı" bloğunu olduğu gibi yapıştır; blok bölüm bağlantısını, katalog/paket/dışlanan sırasını ve durdurma kuralını taşır.
> Sade bağlantı listesi: [linkler.md](linkler.md) · ham liste: https://raw.githubusercontent.com/spgroupenerji/agents-tr/main/05-arayuz-tasarimi/linkler.md · Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

Çıktısı tarayıcıda çalışan canlı arayüz, tasarım sistemi, stil rehberi, vektör ya da mikro etkileşim olanlar.

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | veri | proje | Marka tasarım dillerini `DESIGN.md` olarak toplayan arşiv; proje köküne kopyalanan dosya ile ajan o standartta arayüz üretir. **Sınır:** yalnız Markdown; araç ve bağımlılık yok. Katalogda `dislananlar` içindedir (veri satırı; `.agents/veri` hedefi şema dışı); otomatik kurulmaz, elle kopyalanır. | kurulmaz | elle kopyalanırsa `.agents/veri/awesome-design-md/design-md/` altında 84+ `DESIGN.md` · proje kökünde seçilen `DESIGN.md` |
| [smokich.gosem.dev](https://smokich.gosem.dev/stil/) | site | site | 11 hazır video stili ve `/stil` istemi; storyboard, ses ve efekt istemi üretir. **Sınır:** Tarayıcı; headless Chrome yalnız ayrılan Chrome'un izole profiliyle (ya da Playwright'ın kendi izole profiliyle), kişisel profil kullanılmaz; FFmpeg; sesli videoda Whisper. | site | Site erişilebilir · `/stil` akışı tarayıcıda çalışır |
| [motiondivision/motion](https://github.com/motiondivision/motion) | kütüphane | proje | React, Vue ve JavaScript için gesture, yay, layout geçişi ve scroll bağlantılı animasyon kütüphanesi (eski adı Framer Motion); canlı web arayüzünde mikro etkileşimler için. **Sınır:** proje bağımlılığı; sürüm upstream. | node-proje | `package.json` bağımlılığında `motion` · `npm ls motion` |
