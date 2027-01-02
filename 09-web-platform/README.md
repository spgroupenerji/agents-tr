---
description: "Web platformu doğruluğu ve tasarım mühendisliği ortak proje kataloğu. 08 arayüz tasarımı, 10 programatik video ve 15 hareket ve görsel efekt bölümlerinin ortak web platformu katmanıdır; bu dizin yalnız açık taleple projeye kurulur."
version: "v202701020417"
---

# 09. Web Platformu

> **Bu bölümü projeye kur:** [README.md](../README.md#2-proje-bölümü-03-0516) tek proje istemine bölüm numarası `09` ve seçim (`hepsi` ya da ad listesi) ile verilir; istem katalog → paket sırasını, dışlanan gerekçelerini ve durdurma kuralını taşır.
> Sade bağlantı listesi: [linkler.md](linkler.md) · Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

Web platformu doğruluğu ve tasarım mühendisliği bu bölümde toplanır: HTML/CSS/JS platform kılavuzları, Chrome eklentileri ve hareket/tasarım mühendisliği becerileri. Web arayüzü projeleri 08 + 09 + 15, kod tabanlı video projeleri 09 + 10 + 15 kurar; araçlar bölümlere kopyalanmaz.

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) | skill (2) | proje | Google Chrome, Microsoft Edge, Mozilla Firefox ve MDN ekiplerinin birlikte yürüttüğü güncel web platformu kılavuzları: `modern-web-guidance` (209 Markdown kılavuz + yerel CLI `search`/`retrieve`/`legacy-scan`) ve `chrome-extensions` (Manifest V3) becerileri. **Sınır:** Apache-2.0; Node ≥22 (CLI); beceriler `web-platform` paketiyle `.agents/skills/modern-web-guidance` ve `.agents/skills/chrome-extensions` altına kopyalanır; ağ. | skill-paketi (web-platform) | `.agents/skills/modern-web-guidance/SKILL.md` · `.agents/skills/chrome-extensions/SKILL.md` |
| [emilkowalski/skills](https://github.com/emilkowalski/skills) | skill (çoklu) | proje | Vercel ve Linear deneyimine dayanan tasarım mühendisliği, animasyon, jest, mobil-web ve mikro etkileşim becerileri; 23 `SKILL.md` (`animate`, `animate-expo`, `apple-design`, `choreograph`, `gestures`, `review-animations`, `write-swift` vb.). **Sınır:** MIT; beceriler `web-platform` paketiyle `.agents/skills` altına kopyalanır; React Native/Expo ve Swift becerileri ilgili platformları gerektirir; ağ. | skill-paketi (web-platform) | `.agents/skills/animate/SKILL.md` · `.agents/skills/apple-design/SKILL.md` · `.agents/skills/mobile-native/SKILL.md` |
