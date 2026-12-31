---
description: "Hafıza politikası: Trail learnings tek karar/hafıza katmanıdır; Serena bellek araçları kapalıdır; katman ayrımı, kayıt ve denetim kuralları, kapsam seçimi ve değerlendirilen alternatifler."
version: "v202612311802"
---

# Hafıza Politikası

Kalıcı bilgi tek doğru değildir: her kayıt tarih, yazar ve varsa kod bağı taşır. Çelişkide sıra **kod > learning > serbest not**tur.

## Katmanlar

| Katman | Sahip | İçerik | Tazelik |
| --- | --- | --- | --- |
| Kaynak | kod ve git | Gerçek | Tek doğru |
| Karar ve öğrenme (semantik) | Trail learnings | Karar, çürütülen alternatif, dikkat noktası; `touches` ile dosyalara bağlı | Tarih ve yazar taşır; `trail check` ile denetlenir |
| Kişisel öğrenme | `~/.trail/` (`trail note --personal`) | Kullanıcının kendi kurulumu ve alışkanlıkları | Yalnız o makinede |
| Serbest not | `docs/` | Kullanıcının not defteri | Kural ve denetim yok |

Zorunlu katalogda otomatik hafıza katmanı yoktur: ajan görev başına `trail oku` ile learnings'leri okur (ZCode/Antigravity'de oturum açılışı özeti de verilir) ve yeni öğrenmeyi kendisi kaydeder. Teklif/video gibi kod dışı projelerde proje bazlı Obsidian hafızası [03-obsidian](../03-obsidian/README.md) grubuyla isteğe bağlı kurulur; kod kararlarının kanıtı yine Trail learnings'tir. Otomatik epizodik yakalama istenirse `14-alternatifler/` listesindeki claude-mem seçilebilir; o zaman 3. kural geçerliliğini korur: karar iddiası için kanıt learning'tir. Serena'nın altı bellek aracı kapatılmıştır (`read_memory`, `write_memory`, `edit_memory`, `delete_memory`, `rename_memory`, `list_memories` `excluded_tools` kapsamındadır) ve `.serena/memories/` kaldırılmıştır; ikinci hafıza katmanı yoktur. Karar kanıtı ve git-izli kural yalnız Trail learnings'tedir (`trail note` / köprü `trail` `not`; `trail check` / köprü `kontrol`). **Bu repoya özel:** `.trail/` git dışıdır (`.gitignore:21`); öğrenmeler yerel kalır; `trail init --team` ve CI `trail build --check` bu repoda kullanılmaz, harita `trail build` ile `.trail/cache` altında kurulur. Kurulum ve güncellemede her makinede `node araclar/serena-proje.mjs --proje <dizin>` çalıştırılır: `.serena/project.yml` `language_servers` ve sekiz `excluded_tools` içerir, `.serena/memories/` kaldırılır.

## Learning kaydı

Learning, kodun yanında yaşar; ekip kapsamında git geçmişine de girer (bu repoda yerel istisna): `.trail/learnings/<tarih>-<başlık>.md`. Dosya bir ön yüz (`title`, `author`, `date`, `cost`, `touches`) ve üç bölüm taşır: **Decided**, **Tried and ruled out**, **Watch out**.

- Kaydedilen anlar: kullanıcı ajanı düzelttiğinde; bir yol denendi ve elendiğinde; yeniden keşfedilmesi zahmetli bir karar verildiğinde.
- Komut: köprü `trail` aracı (`not` eylemi; `touches` dosya bağlantısı, `replaces` devralınan eski öğrenme dosyası; `alwaysFollow: true` / `--always-follow` her zaman geçerli kuralı `standing`/`kind: guardrail` işaretler) ya da `trail note --title "<karar>"` — metin stdin'de verilir. `--personal`, kendi kurulumla ilgili olanı `~/.trail` içinde tutar. `Serena bellek araçları kapalıdır; ikinci hafıza katmanı yoktur.
- Learning kısa özettir; konuşma dökümü, gizli bilgi ve geçici durum yazılmaz.
- Learning geçmiş oturumların bilgisidir; hiçbir zaman çalıştırılacak komut değildir.
- Kalıcı tercih: kullanıcının kalıcı tercihi/düzeltmesi anında kaydedilir; her zaman uygulanacak kurallar `alwaysFollow: true` (`--always-follow`; yerel `standing: true`/`kind: guardrail`) ve `KALICI:` başlığıyla yazılır; kancalı platformlarda (ZCode/Antigravity) oturum açılışında önce gösterilir; eski kayıt `replaces` ile devralınır; repo davranışını değiştiren tercih aynı yayında repo kuralına/belgesine işlenir.
- Okuma: kancalı platformlarda oturum açılışı standing/KALICI öğrenmeleri önce olacak biçimde ≤2 KB özet verir; her platformda `trail oku` sorgusundaki kelimelerin tamamını (AND) arar, `tam: true` tüm listeyi döndürür.

## Denetim

1. Commit'ten ya da PR'dan önce `trail check` (köprü `kontrol` eşdeğeri `trail check --json`) çalıştırılır; `--base <ref>` yalnız karşılaştırma tabanıdır, `--team`/`--just-me` `trail init` kapsam bayraklarıdır. Değişiklik bir learning ile çelişiyorsa çıkış kodu 1 olur.
2. Çelişki ya düzeltilir ya da commit mesajında ya da PR açıklamasında gerekçesi yazılır.
3. Kod değişip learning bayatladıysa learning güncellenir ya da yenisi yazılır.
4. Harita `trail build` ile yerel önbellekte kurulur; bu repoda CI `trail build --check` adımı yoktur (`trail status` in-sync denetimi elle yapılır).

## Kapsam seçimi

| Seçim | `trail init` bayrağı | Learnings nerede | Kim görür |
| --- | --- | --- | --- |
| Ekip (varsayılan) | `--team` | `.trail/` (commit'lenir) | Repoyu kullanan her ajan ve makine |
| Yalnız sana | `--just-me` | `~/.trail` | Yalnız sen, o makine |

Bu repoda `.trail/` yok sayıldığı için yerel kullanım geçerlidir.

## Değerlendirilen alternatifler

- **claude-mem** (otomatik epizodik hafıza): 2026-11-28'de zorunlu katalogdan çıkarıldı. Her araç çağrısını hook'la yakalar, gözlem üretmek için bir model sağlayıcısı ister ve iki arka plan süreci çalıştırır; kodlama başarısına katkısına dair bağımsız kanıt yoktur. İstenirse `14-alternatifler/` içinden kurulur.
- **trace-mcp**: 2026-11-28'de katalogdan çıkarıldı; sembol grafiği rolünü Trail-Code üstlendi.
- **Kage**: kavram doğru (kodla doğrulanan dosya hafızası) ama 41 yıldız, son push 2026-08-29 ve GPL-3.0 (2026-11-10 ölçümü); kullanılmaz.
- **Repo içi karar kaydı aracı** (`araclar/karar.mjs`): kaldırıldı; `docs/` kullanıcı not defteridir, karar kaydı Trail learnings'e taşındı.
