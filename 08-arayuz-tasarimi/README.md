---
description: "Arayüz tasarımı, marka tasarım dili ve anti-slop denetim proje kataloğu. Bu dizin yalnız açık taleple projeye kurulur; bölüm linkini yapıştırıp bunu kur demek yalnız bu bölümü kurar."
version: "v202701020417"
---

# 08. Arayüz Tasarımı ve Denetim

> **Bu bölümü projeye kur:** [README.md](../README.md#2-proje-bölümü-03-0516) tek proje istemine bölüm numarası `08` ve seçim (`hepsi` ya da ad listesi) ile verilir; istem katalog → paket sırasını, dışlanan gerekçelerini ve durdurma kuralını taşır.
> Sade bağlantı listesi: [linkler.md](linkler.md) · Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

Çıktısı tarayıcıda çalışan canlı arayüz olan projelerde tasarım kararı, marka standardı (`DESIGN.md`) ve anti-slop denetimi için kullanılır. Web platformu katmanı [09-web-platform](../09-web-platform/README.md), hareket ve görsel efekt katmanı [15-hareket-ve-gorsel-efekt](../15-hareket-ve-gorsel-efekt/README.md) grubundadır; web arayüzü projelerinde üç bölüm birlikte kurulur.

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | veri | proje | Marka tasarım dillerini `DESIGN.md` olarak toplayan arşiv; proje köküne kopyalanan dosya ile ajan o standartta arayüz üretir. **Sınır:** yalnız Markdown; araç ve bağımlılık yok. Katalogda `dislananlar` içindedir (veri satırı; `.agents/veri` hedefi şema dışı); otomatik kurulmaz, elle kopyalanır. | kurulmaz | elle kopyalanırsa `.agents/veri/awesome-design-md/design-md/` altında 84+ `DESIGN.md` · proje kökünde seçilen `DESIGN.md` |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | skill / CLI | proje | Ajanın ürettiği jenerik "AI slop" tasarımı deterministik dedektör kurallarıyla yakalayan, tarayıcıda canlı yineleme yaptıran tasarım kılavuzu ve becerisi; UI denetimi, tipografi, erişilebilirlik ve DESIGN.md çıkarımı. **Sınır:** Apache-2.0; Node ≥18.19 (npx); beceri proje `.agents/skills/impeccable` altına kopyalanır; motor ilk kullanımda `~/.impeccable/bin/` altına inebilir; görsel doğrulama yalnız ayrılan Chrome'un izole profiliyle (ya da Playwright'ın kendi izole profiliyle) yapılır, kişisel Chrome profili kullanılmaz; ağ. | proje-kur (katalog) | `.agents/skills/impeccable/SKILL.md` · `.agents/skills/impeccable/scripts/impeccable` |
