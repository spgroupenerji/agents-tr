---
description: "Obsidian ve ajan hafızası proje kataloğu: Obsidian becerileri, proje kancası (SessionStart/UserPromptSubmit/PreInvocation), AGENTS.md kuralı ve kasaya otomatik hafıza akışı. Bu dizin yalnız açık taleple projeye kurulur."
version: "v202612171645"
---

# 03. Obsidian ve Ajan Hafızası

> **Bu bölümü projeye kur (kopyala-yapıştır):** [README.md](../README.md#03-obsidian) "03 Obsidian" bloğunu olduğu gibi yapıştır; blok bölüm bağlantısını, katalog/paket sırasını, kanca notunu ve durdurma kuralını taşır.
> Sade bağlantı listesi: [linkler.md](linkler.md) · Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [obsidianmd/obsidian-skills](https://github.com/obsidianmd/obsidian-skills) | skill paketi (7 beceri) | proje | Obsidian Markdown, Bases, JSON Canvas, CLI, Headless, Defuddle ve Knap becerileri. **Sınır:** MIT 1.2.3; beceriler yalnız projenin `.agents/skills` dizinine kopyalanır; Obsidian masaüstü uygulaması makine düzeyindedir, projeye kurulmaz; kasa erişimi için `.agents/obsidian/ayar.json` ya da `OBSIDIAN_SP_KASA` gerekir; kanca yalnız `hafiza/` ve `01_calisma/` sayfalarını okur, `kayitlar/` ve `raw/` okunmaz. | skill-paketi (obsidian) + proje-kur (obsidian-hafiza) | `.agents/skills/obsidian-cli/SKILL.md` · `.agents/obsidian/kanca.mjs` · `AGENTS.md` içinde `agents-tr:kural:obsidian` bloğu · ZCode `.zcode/config.json` veya Antigravity `.agents/hooks.json` kanca girdisi |

## Ne kurar?

- **Beceriler:** Yedi Obsidian becerisi `<proje>/.agents/skills/` altına gelir; global `~/.agents/skills` köküne ve başka projeye yazılmaz.
- **Kanca betiği:** `.agents/obsidian/kanca.mjs`; kasayı bulur, hafıza sayfalarını ve aktif proje `KONU.md` dosyasını okur, platform kancasına bağlam döndürür.
- **Yönetilen kural:** Proje `AGENTS.md` dosyasına `agents-tr:kural:obsidian` işaretli blok eklenir; kanca çalışmayan platformlarda da okuma/yazma disiplinini taşır.
- **Platform kancası:** ZCode'da `.zcode/config.json` içine `SessionStart` ve `UserPromptSubmit`; Antigravity'de `.agents/hooks.json` içine `SessionStart` ve `PreInvocation` yazılır. OpenCode ve DSH'de kanca yazılmaz; beceriler ve `AGENTS.md` kuralı geçerlidir.

## Kanca davranışı

- **Oturum başı (`SessionStart`):** Kasadan `hafiza/INDEKS.md`, `hafiza/PROFIL.md`, `hafiza/BECERI-DISIPLINI.md` ve eşlenen `01_calisma/<proje>/KONU.md` bağlama enjekte edilir; Obsidian uygulamasının açık olması gerekmez (dosya doğrudan okunur).
- **İstek başı (`UserPromptSubmit` / `PreInvocation`):** Kısa hatırlatma (SP okunuşu tek kelime `Sepe`, ekran metni `SP GROUP`, kararın `KONU.md` ve günlüğe yazılması) eklenir. İstek video/seslendirme/sunum ise `hafiza/MEDYA-VE-MARKA.md` §1–2, teklif ise `hafiza/BECERI-DISIPLINI.md` §3 ilgili bölümü enjekte edilir.
- **Yazma ve push:** Kararlar `01_calisma/<proje>/KONU.md`, günlük `gunluk/YYYY/MM/YYYY-MM-DD.md`, kalıcı tercihler `hafiza/PROFIL.md` dosyasına yazılır; push yalnız kullanıcı açıkça isterse kasanın `araclar/kasa-push.ps1` betiğiyle yapılır.

## Ayar ve sınırlar

- **Kasa yolu çözümü:** `OBSIDIAN_SP_KASA` ortam değişkeni → `.agents/obsidian/ayar.json` (`{"kasa":"<yol>","proje":"<01_calisma adı>"}`) → `~/01-github/obsidian-sp` → `C:\01-github\obsidian-sp`. Kasa bulunamazsa kanca kısa uyarı enjekte eder; işi durdurmaz.
- **Kanca incelemesi:** ZCode çalışma alanı kancaları ilk kullanımda Settings → Hooks incelemesi ister; Antigravity çalışma alanı kancaları Restricted Mode'da güven onayı ister. Bu onay kurulumu değil, çalışma alanının kancayı çalıştırmasını etkinleştirir.
- **Sırlar:** Kanca `kayitlar/` ve `raw/` okumaz; sırlar çıktıya, loga veya repoya yazılmaz. Gizli değerler kasa dışına kopyalanmaz.
- **Kaldırma:** `proje-kur.mjs kaldir obsidian-hafiza` yönetilen kural bloğunu ve platform kanca girdisini kaldırır, kanca betiğini siler; `skills-yukle.mjs kaldir obsidian` becerileri kaldırır.
