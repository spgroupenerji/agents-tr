---
description: "Sürekli aktif yüklenen çekirdek araç kataloğu: zorunlu çekirdek ve Windows'a özgü çekirdek MCP, CLI ve beceri listesi."
version: "v202701020339"
---

# Ajan Araçları Kataloğu

> Kaynak: kullanıcı notları ve resmî repo/sayfa açıklamaları
> Sade bağlantı listesi: [linkler.md](linkler.md) · Araç kullanım sırası: [arac-talimati.md](arac-talimati.md) · Telemetri tablosu: [telemetri.md](telemetri.md)
> Bu katalogdaki **çekirdek** araçlar ve beceriler kurulum kapsamındaki bütün ajanlarda, **çekirdek-windows** satırları yalnız Windows 10/11'de **sürekli aktif** olarak kurulur. **Sürekli aktif**, MCP sunucusunun bağlı ve etkin olmasıdır; platform yerel ertelemeyi destekliyorsa araç şemaları her istekte gönderilmez, yalnız çağrı anında yüklenir ([platformlar.md](../platformlar.md)). Kurulum ayrıntıları [envanter.md](envanter.md) dosyasındadır. Kurulum ve güncelleme yalnız bu dizin (çekirdek) ile [02-opsiyoneller](../02-opsiyoneller/README.md) seçimi içindir; `03`, `05`–`14` proje katalogları kullanıcıya özeldir; `04` opsiyonel paket, `denenecekler`, `alternatifler` ve `dokumantasyon` referans havuzlarıdır.

## Katalog ekleme denetimi

`01-yuklenecekler/` çekirdek kataloğuna ya da `02-opsiyoneller/` kataloğuna yeni satır eklemek için bağlantı verildiğinde ajan satırı eklemeden önce iki denetimi yapar ve sonucu kullanıcıya tek cümleyle bildirir:

- **Kurulabilirlik:** Repo kurulabilir bir araç veya beceri sunuyor mu; türü, lisansı, platform desteği ve kurulum yöntemi nedir?
- **Dış servis ve API anahtarı:** Araç çalışmak için dış API anahtarı, hesap, abonelik veya harici servis istiyor mu; anahtar/hesap zorunlu mu, yoksa anahtarsız da çalışıyor mu?

Zorunlu dış API anahtarı ya da hesap gerektiren satır eklenmeden önce kullanıcıya açıkça uyarılır: "Bu araç dış API anahtarı/hesabı istiyor; anahtarsız çalışmıyor. Yine de `01-yuklenecekler/` kataloğuna ekleyelim mi?" Kullanıcı onayı olmadan satır eklenmez. Anahtar isteğe bağlıysa uyarıda bu ayrım yazılır. Bu kural katalog ekleme ve taşıma işlerinde her oturumda uygulanır; kurulum sırasındaki kimlik bilgisi davranışı `KURULUM.md` Aşama 3 adım 8'dedir.

## Kod zekâsı, yöntem ve inceleme

- https://github.com/upstash/context7 - Kütüphane ve framework dokümantasyonunu sürüm bazlı MCP üzerinden vererek uydurma API kullanımını engelleyen platform.
- https://github.com/trailhq/Trail-Code - Ajan için kendi öğrenme katmanı olan kod zekâsı aracı (0.32.0): tree-sitter ile dosya, fonksiyon ve çağrı grafiğinden oluşan harita kurar (model ve anahtar gerektirmez, kod değişince kendini tazeler); `.trail/learnings/` altındaki koda bağlı karar kayıtlarını (`touches`) görev başında ajana getirir ve `trail check` ile commit'i bu kararlara karşı denetler. Ayrı `trail mcp` girdisi kurulmaz; CLI + tek `yerel-araclar` köprüsü `trail` aracı (sıcak süreç içi grafik + otomatik CLI yedek; `oku`, `not`, `kontrol`, `harita`, `ara`, `hepsi`, `sembol`, `cagri` eylemleri ve `dizin` parametresi destekli, `DO_NOT_TRACK=1`) olarak çalışır (MIT).
- https://github.com/mksglu/context-mode - Araç çıktısını sandbox'ta filtreleyip bağlamı hafifleten bağlam sıkıştırma MCP sunucusu (üretici iddiası: %98'e varan azaltma). Yalnız büyük dış çıktı/log için kullanılır; desteklenen platformda (ZCode pilotu) resmî hook'lar büyük Read/Bash/WebFetch çıktısını otomatik sandbox'a yönlendirir, desteklenmeyende MCP-only çalışır.
- https://github.com/oraios/serena - Dil sunucuları (LSP) üzerinden anlamsal arama, sembol düzeyinde okuma, düzenleme ve refactor yapan MCP araç seti (sabit 2.1.0); 40+ dil (PHP, Python, Rust, TypeScript, JavaScript, CSS/SCSS, Vue, Svelte dahil) destekler (GPL-3.0-or-later çekirdek, SolidLSP MIT).
- https://github.com/redhat-et/ripwire - Kodlama ajanları için sıfır bağımlılıklı C++23 CLI (0.7.3): repoyu okumadan `--for` ile doğru dosyaları bulur, blast radius ve çalıştırılacak testleri çıkarır, `--test-gate` ile test kapısı kurar; `--edit-check`, `--quality-delta`, `--safe-delete` köprüde sırasıyla `duzen_kontrol`, `kalite_kapi`, `silme_kontrol` eylemleridir; `--doctor` kurulum doğrulaması, `--scan-skills` beceri kopya öncesi taramasıdır. CLI + 16 kullanıcı becerisi (`ripwire-*`; katkıcı beceri kurulmaz; beceriler iş akışı referansıdır, komutlar köprü eylemine eşlenir) + yerel araç köprüsü (`ripwire`; 8 eylem; bayrak desteği `ripwire --help` ile denetlenir) olarak kurulur, kanca kurulmaz (upstream: Windows'ta sınanmamış) ve ayrı MCP sunucusu açılmaz (Apache-2.0).
- https://github.com/ChromeDevTools/chrome-devtools-mcp - Resmî Chrome DevTools aracı (1.17.0); paket `chrome-devtools` CLI'ı ve uzman becerileri içerir (MCP girdisi yoktur). Derin teşhis `tarayici.mjs cd` sarmalayıcısıyla ayrılmış Chrome'a `--browserUrl` ile bağlanır; kullanım istatistiği ve CrUX varsayılan kapalıdır (`--performanceCrux=false --usageStatistics=false`). Ajanlar yalnız kullanıcının ayırdığı Chrome'u ve o Chrome'un kendi profilini kullanır; kişisel Chrome'a dokunulmaz.
- https://github.com/vercel-labs/agent-browser - Ajanlar için Rust CLI tarayıcı otomasyonu (Apache-2.0, 0.45.1): `snapshot` ile `@e1` referanslı erişilebilirlik ağacı, tıklama/form/gezinme, `vitals`, `trace`/`profiler`, `console`/`errors`, oturum ve kimlik akışları; günlük iş `tarayici.mjs ab` sarmalayıcısıyla ayrılmış Chrome'a `--cdp` ile bağlanır, MCP girdisi yoktur. `memory-leak-debugging`/`debug-optimize-lcp` gibi derin analizler chrome-devtools vitrinindedir.
- https://github.com/DietrichGebert/ponytail - Ajanı "odadaki en tembel kıdemli geliştirici" gibi düşündürerek üçüncü parti paket ve aşırı mühendislik yerine en küçük çözümü seçtiren YAGNI becerisi.
- https://github.com/tt-a1i/simplify-codebase - Kod tabanındaki gereksiz soyutlama ve karmaşıklığı davranışı bozmadan kanıtlayıp temizleyen analiz becerisi.
- https://github.com/BehiSecc/VibeSec-Skill - Web uygulamalarında güvenli kod yazımı için "bug hunter" bakışı kazandıran beceri: erişim kontrolü ve IDOR, XSS, CSRF, istemci tarafı secret sızıntısı, açık yönlendirme, SSRF, güvensiz dosya yükleme, SQL enjeksiyonu, XXE, yol geçişi ve JWT güvenliği; Apache-2.0 lisanslı tek `SKILL.md` (`vibesec`).
- https://github.com/obra/superpowers - Ajanı beyin fırtınası, şartname, planlama, TDD, sistematik hata ayıklama, alt ajanla paralel yürütme ve tamamlama doğrulaması adımlarından geçiren metodoloji çerçevesi (MIT, 15 beceri). Resmî eklenti yolları yanında kanonik `~/.agents/skills` köküne 15 beceri kopyalanır; `using-superpowers` sohbet başında yüklenir.

## İşletim sistemine özgü araçlar

Bu bölümdeki `çekirdek-windows` satırları yalnız Windows 10/11 x64/ARM64'te zorunlu ve sürekli etkindir; diğer işletim sistemlerinde satır `atlandı (işletim sistemi)` olarak raporlanır ve hiçbir yapılandırmaya yazılmaz. Bugün katalogda yalnız Windows satırı vardır.

- https://github.com/QwinkleTee/fastsh - Windows 10/11 için tek dosyalık Rust ikilisi (MIT): komutları kalıcı süreçte çalıştırıp kabuk başlatma ve boru (pipe) bekleme gecikmesini kaldırır; 59 yerleşik komut, `run_batch` ile paralel toplu yürütme, web çıktısını yapısal haritaya indirgeyen `fetch` ve `run`, `run_batch`, `session` araçlı MCP sunucusu. İndirilen ikiliden `install --with-rules --only <kurulu ajanlar>` ile kurulur: önce `--dry-run` ile önizlenir, sonra MCP girdisi, kural bloku ve PreToolUse zorlayıcı kanca kurulur; Başlat menüsü kısayolu `fastsh.lnk` ve kurulumcunun `*.fastsh.bak` yedekleri kurulum atığıdır (Aşama 6'da silinir). Yalnız Windows 10/11 x64/ARM64.

## Yerel altyapı

- [Yerel araç köprüsü](arac-rolleri.md) - ripwire'ın tek MCP yüzeyini ve Trail'in kod grafiği/öğrenme yüzeyini toplayan sıfır bağımlılıklı yerel köprü: 3 kaba araç (`yerel_durum`, `ripwire`, `trail` — `trail`: `oku`, `not`, `kontrol`, `harita`, `ara`, `hepsi`, `sembol`, `cagri` eylemleri ve `dizin` parametresi), code-mode modülü (`araclar.mjs`) ve ZCode talimat kancası (`--talimat`; metnin tek kaynağı [arac-talimati.md](arac-talimati.md)'dir).

Araç rolleri, olay ve repo sahipliği: [arac-rolleri.md](arac-rolleri.md). Araç kullanım sırası ve kural bloku: [arac-talimati.md](arac-talimati.md). Hafıza katmanları ve saklama: [hafiza-politikasi.md](hafiza-politikasi.md). Telemetri varsayılanları ve kapatma anahtarları: [telemetri.md](telemetri.md).
