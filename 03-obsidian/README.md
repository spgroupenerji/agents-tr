---
description: "Obsidian ve ajan ikinci beyni proje kataloğu: Obsidian becerileri, proje kancası (SessionStart/UserPromptSubmit/PreInvocation), ikinci beyin okuma-yazma sözleşmesi, kanca olmayan platformlar için CLI bayrakları ve yönetilen AGENTS.md kuralı. Bu dizin yalnız açık taleple projeye kurulur."
version: "v202612201307"
---

# 03. Obsidian ve Ajan Hafızası

> **Bu bölümü projeye kur (kopyala-yapıştır):** [README.md](../README.md#03-obsidian) "03 Obsidian" bloğunu olduğu gibi yapıştır; blok bölüm bağlantısını, katalog/paket sırasını, kanca notunu ve durdurma kuralını taşır.
> Sade bağlantı listesi: [linkler.md](linkler.md) · Sözleşme: [../araclar/proje-kur/PROJE-KURULUM.md](../araclar/proje-kur/PROJE-KURULUM.md)

| Repo | Tür | Kapsam | Rol ve kritik sınırlar | Kurulum stratejisi | Doğrulama |
| --- | --- | --- | --- | --- | --- |
| [obsidianmd/obsidian-skills](https://github.com/obsidianmd/obsidian-skills) | skill paketi (7 beceri) | proje | Obsidian Markdown, Bases, JSON Canvas, CLI, Headless, Defuddle ve Knap becerileri. **Sınır:** MIT 1.2.3; beceriler yalnız projenin `.agents/skills` dizinine kopyalanır; Obsidian masaüstü uygulaması makine düzeyindedir, projeye kurulmaz; kasa erişimi için `.agents/obsidian/ayar.json` ya da `OBSIDIAN_SP_KASA` gerekir; kanca kasa içinde yalnız `hafiza/` sayfaları ve aktif `01_calisma/<proje>/KONU.md` dosyasını okur, `kayitlar/` ve `raw/` okunmaz; oturum bağlamı 24000, istek bağlamı 18000 baytla sınırlıdır. | skill-paketi (obsidian) + proje-kur (obsidian-hafiza) | `.agents/skills/obsidian-cli/SKILL.md` · `.agents/obsidian/kanca.mjs` · `node .agents/obsidian/kanca.mjs --durum` · `AGENTS.md` içinde `agents-tr:kural:obsidian` bloğu · ZCode `.zcode/config.json` veya Antigravity `.agents/hooks.json` kanca girdisi |

## Ne kurar?

- **Beceriler:** Yedi Obsidian becerisi `<proje>/.agents/skills/` altına gelir; global `~/.agents/skills` köküne ve başka projeye yazılmaz.
- **Kanca betiği:** `.agents/obsidian/kanca.mjs`; kasayı bulur, ikinci beyin sayfalarını ve aktif proje `KONU.md` dosyasını okur, platform kancasına bağlam döndürür. Elle kullanım bayrakları: `--durum`, `--baglam`, `--istem "<görev>"`.
- **Yönetilen kural:** Proje `AGENTS.md` dosyasına `agents-tr:kural:obsidian` işaretli blok eklenir; kanca çalışmayan platformlarda da okuma/yazma disiplinini taşır.
- **Platform kancası:** ZCode'da `.zcode/config.json` içine `SessionStart` ve `UserPromptSubmit`; Antigravity'de `.agents/hooks.json` içine `SessionStart` ve `PreInvocation` yazılır. OpenCode ve DSH'de kanca yazılmaz; kural bloğu, beceriler ve `node .agents/obsidian/kanca.mjs --baglam` / `--istem "<görev>"` elle kullanılır.

## Kanca davranışı

- **Oturum başı (`SessionStart`):** Kasadan `hafiza/INDEKS.md`, `hafiza/PROFIL.md`, `hafiza/BECERI-DISIPLINI.md` ve eşlenen `01_calisma/<proje>/KONU.md` bağlama enjekte edilir. Sayfa başına üst sınırla (KONU 8000, PROFIL 6000, INDEKS 5000, BECERI 6000 bayt; öncelik sırası KONU → PROFIL → INDEKS → BECERI) toplam 24000 bayta sığdırılır; aşılan bölüm satır sınırı gözetilerek kısaltılır, `KONU.md` aşılırsa son (güncel) kararlar korunur. Obsidian uygulamasının açık olması gerekmez (dosya doğrudan okunur). `startup|resume|fork|clear|compact` eşleşmesi her yeniden yüklemede bağlamı tazeler.
- **İstek başı (`UserPromptSubmit` / `PreInvocation`):** Yalnız ilgili konu ilk kez görüldüğünde enjekte edilir; ilgisiz isteklerde çıktı boştur:
  - **Medya/marka** (video, seslendirme, TTS, sunum, slayt, PPTX/PDF, görsel, logo, reklam, animasyon vb.): `hafiza/MEDYA-VE-MARKA.md` §1–4 (telaffuz, güncel ses tercihi, görsel kalite, kurgu/sunum).
  - **Teklif/yazışma** (teklif, RFQ, fiyat, müşteri, şartname, sözleşme, tedarikçi, yazışma, e-posta vb.): `hafiza/BECERI-DISIPLINI.md` §3 akışı ve `kayitlar/sp-group-enerji.md` + `01_calisma/<proje>/KONU.md` okuma talimatı.
  - **Platform/MCP** (ZCode, Antigravity, OpenCode, DSH, MCP, kanca/hook/platform ayarı, `mcp_config`, `hooks.json`, `proje-kur` vb.): `hafiza/PLATFORMLAR.md`.
  - **Kritik kayıt** (kaydet, unutma, bundan sonra, tercih, kural vb.): oturumda bir kez tek satır kayıt biçimi ve hedef dosya hatırlatması; istek metni enjekte edilmez.
- **Oturum durumu ve tekrar önleme:** ZCode `session_id`, Antigravity `conversationId` başına geçici dizinde (`os.tmpdir()`, Windows'ta `%TEMP%`) yalnız kategori bayrakları (medya, teklif, platform, kayıt) ve istek özeti (hash) tutulur; aynı isteğin ikinci Antigravity çağrısı boş döner. Bu dosyalarda istek metni, kasa içeriği veya sır yoktur. `SessionStart` (compact dâhil) durumu sıfırlar; ilgili bölümler yeniden enjekte edilir. İstek bağlamı 18000 baytla sınırlıdır.
- **Kayıt disiplini:** Kullanıcının söylediği kalıcı kural/tercih/karar/düzeltme duyulur duyulmaz kasaya tek satır (`- YYYY-MM-DD: <karar> — <kısa neden/kaynak>`, ~160 karakter) yazılır; ayrıntı, ham çıktı ve tekrar yazılmaz; eski karar silinmez, yeni tarihli satır eklenir. Proje kararı `01_calisma/<proje>/KONU.md` (tek sayfa), kalıcı tercih `hafiza/PROFIL.md`, günlük özet `gunluk/YYYY/MM/YYYY-MM-DD.md` (3-8 satır), alan kuralı ilgili `hafiza/*.md`; aynı bilgi kopyalanmaz.
- **Yazma ve push:** `obsidian vault=obsidian-sp create|append` ya da doğrudan dosya; push yalnız kullanıcı açıkça isterse kasanın `araclar/kasa-push.ps1` betiğiyle yapılır.

## İkinci beyin sözleşmesi

- **Başlangıç:** Oturum başı bağlamı bağlayıcıdır; ajan işe başlarken `INDEKS` okuma sırasını ve `KONU.md` kararlarını uygular. Kanca yoksa aynı bağlam `node .agents/obsidian/kanca.mjs --baglam`, göreve özgü bölümler `node .agents/obsidian/kanca.mjs --istem "<görev>"` ile alınır.
- **Çıktı öncesi:** `hafiza/INDEKS.md` haritasına göre konuya özgü `wiki/` özet kartı, `kayitlar/`, `gunluk/` ve `01_calisma/<proje>/KONU.md` okunur; iddia kaynak/tarih/durumla (`gecerli`, `dogrulanmali`, `bayat`) eşlenir; bayat bilgiden güncel cevap üretilmez. Tam kasa dökümü yapılmaz; özet kartı → gerekirse orijinal.
- **Çıktı uyumu:** Video, teklif, sunum, tasarım ve yazışma çıktıları kullanıcının kayıtlı tercih, ses/marka, görsel, teklif ve üslup deneyimine uygun üretilir; kasadaki güncel tercih ve yasaklar uygulanır.
- **Kod disiplini korunur:** Kasa kaydı kanıt yerine geçmez; kod kalitesi, güvenlik, test/doğrulama, ölçüm ve araç disiplini aynen sürer. Kasa yalnız özet katmanıdır; ayrıntı ve kanıt ilgili dosya/komutta aranır.
- **Okuma sınırı:** Kanca kasa içinde yalnız `hafiza/` sayfaları ile aktif `01_calisma/<proje>/KONU.md` sayfasını okur; `kayitlar/`, `raw/`, `.obsidian/` ve diğer sayfalar kancaya kapalıdır. Sembolik bağlantıyla kasa dışına ya da başka hedefe işaret eden yollar reddedilir (gerçek yol beklenen kasa yoluyla eşleşmelidir). Görev gerektirirse ajan kasayı CLI/dosya ile okur; sırlar çıktıya, loga veya repoya yazılmaz.

## Ayar, CLI ve sınırlar

- **Kasa yolu çözümü:** `OBSIDIAN_SP_KASA` ortam değişkeni tanımlıysa yalnız o; değilse `.agents/obsidian/ayar.json` içindeki `kasa` (`{"kasa":"<yol>","proje":"<01_calisma adı>"}`) tanımlıysa yalnız o; ikisi de yoksa sırayla `%USERPROFILE%\01-github\obsidian-sp`, `%USERPROFILE%\obsidian-sp`, Windows'ta `C:\01-github\obsidian-sp` denenir. Açık kaynak geçersizse yanlış kasaya düşülmez, uyarı verilir. Kasa kökünde `hafiza/INDEKS.md` bulunmalıdır. Kasa bulunamazsa kanca kısa, eyleme dönük uyarı enjekte eder; işi durdurmaz. `proje` verilmezse proje dizini adı kullanılır; ad güvenlik için tek yol bileşeni olmalıdır.
- **Tanılama:** `node .agents/obsidian/kanca.mjs --durum` proje adını, çözülen kasa yolunu, kaynağı ve beklenen sayfaların varlığını yazar (kasa yoksa çıkış 1). `--baglam` oturum bağlamını, `--istem "<metin>"` istek bağlamını önbelleksiz yazar.
- **Performans sınırları:** Kanca yalnız yerel dosya okur, ağ çağrısı yapmaz; dosya başına okuma 256 KiB, ayar 64 KiB, oturum bağlamı 24000 bayt (sayfa başına öncelikli pay), istek bağlamı 18000 bayt; istek eşleşmesi Türkçe harf katlamalıdır (`GÖRSEL`, `TEKLİF` dâhil). İlgisiz istekte bağlam enjekte edilmez; aynı kategori oturumda bir kez yüklenir, `SessionStart` sıfırlar.
- **Kanca incelemesi:** ZCode çalışma alanı kancaları ilk kullanımda Settings → Hooks incelemesi ister; Antigravity çalışma alanı kancaları Restricted Mode'da güven onayı ister. Bu onay kurulumu değil, çalışma alanının kancayı çalıştırmasını etkinleştirir.
- **Kaldırma:** `node ~/.agents/agents-tr/proje-kur.mjs kaldir obsidian-hafiza --proje . --platform <etkin platform>` yönetilen kural bloğunu ve platform kanca girdisini kaldırır, kanca betiğini siler; `node ~/.agents/agents-tr/skills-yukle.mjs kaldir obsidian` becerileri kaldırır.
