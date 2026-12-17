---
description: "Arayüz tasarımı, marka tasarım dili ve anti-slop denetim proje kataloğu. Bu dizin yalnız açık taleple projeye kurulur; bölüm linkini yapıştırıp bunu kur demek yalnız bu bölümü kurar."
version: "v202612171748"
---

# 07. Arayüz Tasarımı ve Denetim

> **Bu bölümü projeye kur (kopyala-yapıştır):** [README.md](../README.md#07-arayüz-tasarımı) "07 Arayüz tasarımı" bloğunu olduğu gibi yapıştır; blok bölüm bağlantısını, katalog/paket/dışlanan sırasını ve durdurma kuralını taşır.
> Sade bağlantı listesi: [linkler.md](linkler.md) · Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

Çıktısı tarayıcıda çalışan canlı arayüz olan projelerde tasarım kararı, marka standardı (`DESIGN.md`) ve anti-slop denetimi için kullanılır. Web platformu, hareket ve canvas efektleri ortak katmanı [08-web-kodlama-ve-hareket](../08-web-kodlama-ve-hareket/README.md) grubundadır; web arayüzü projelerinde iki bölüm birlikte kurulur.

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | veri | proje | Marka tasarım dillerini `DESIGN.md` olarak toplayan arşiv; proje köküne kopyalanan dosya ile ajan o standartta arayüz üretir. **Sınır:** yalnız Markdown; araç ve bağımlılık yok. Katalogda `dislananlar` içindedir (veri satırı; `.agents/veri` hedefi şema dışı); otomatik kurulmaz, elle kopyalanır. | kurulmaz | elle kopyalanırsa `.agents/veri/awesome-design-md/design-md/` altında 84+ `DESIGN.md` · proje kökünde seçilen `DESIGN.md` |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | skill / CLI | proje | Ajanın ürettiği jenerik "AI slop" tasarımı deterministik dedektör kurallarıyla yakalayan, tarayıcıda canlı yineleme yaptıran tasarım kılavuzu ve becerisi; UI denetimi, tipografi, erişilebilirlik ve DESIGN.md çıkarımı. **Sınır:** Apache-2.0; Node ≥18.19 (npx); beceri proje `.agents/skills/impeccable` altına kopyalanır; motor ilk kullanımda `~/.impeccable/bin/` altına inebilir; görsel doğrulama yalnız ayrılan Chrome'un izole profiliyle (ya da Playwright'ın kendi izole profiliyle) yapılır, kişisel Chrome profili kullanılmaz; ağ. | proje-kur (katalog) | `.agents/skills/impeccable/SKILL.md` · `.agents/skills/impeccable/scripts/impeccable` |
