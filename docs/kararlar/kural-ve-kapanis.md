# Kural ve kapanış kararları

## Bellek ve yanıt

- **Bellek katmanları (2026-11-14):** epizodik gözlem araç belleğinde, koda bağlı karar depodaki karar kaydında tutulur. Çelişkide sıra: kod > tarihli karar > gözlem.
- **Yanıt bütçesi (2026-11-25):** iş ölçeğine göre kısa yanıt (basit işte en fazla 5 satır, çok dosyalı işte 12 satır); kullanıcı ayrıntı isterse sınır kalkar. Ortak proje belleği araç adı taşımaz; envanterde claude-mem satırı tüm kaynakları ve git-remote proje anahtarını taşır.

## Anayasa

- **Kapsam etiketleri (2026-12-03):** §6 kod kalitesi, §8 güvenlik, §9 hata yönetimi ve §11 sürümleme başlıklarına tek parantezlik kapsam etiketi eklendi; kural metni ve numaraları değişmedi. Amaç, yazılım üretmeyen görevlerde bu kuralların yanlış uygulanmasını görünür kılmaktı.
- **Ölçü:** AGENTS-tr 22.937 → 23.059 kod noktası (24.000 sınırının altında); TR/EN 68'er kural, numaralar eşit. İkinci kural katmanı, çekirdek/disiplin bölmesi ve §8'i beceriye taşıma reddedildi.

## Kapanış

- **Ölçüm tablosu (2026-12-05):** `araclar/olcum.mjs --kapanis` araç başına `Araç | Çağrı | Tespit` tablosu üretir (serena, köprü, context7/context-mode, Chrome DevTools, Bash, Read/Edit/Write, Skill/ToolSearch, diğer); altında tek satır toplam. Tablo en çok 8 satır, 12 satırlık kapanış sınırına girmez.
- **Tespit ölçümden türetilir:** köprü 0 → kaçırıldı; Bash okuma+arama Read'den fazlaysa → Read yerine; Edit hataları ve nedenleri; çağrı yoksa "kullanılmadı". Görev yargısı ajanındır.
- **Antigravity Stop denetimi (2026-12-06):** `~/.gemini/config/hooks.json` içindeki Stop kancası son `PLANNER_RESPONSE`u okur; yalnız `executionNum` ≥ 10 olan karmaşık kapanışta çalışır. `kapanis-denetle.mjs` dört bölümün varlığını ve sırasını, tablo toplam satırını, 8 veri satırı ve 12 satır sınırını denetler; uymayan raporu `decision: continue` ile **bir kez** §2.8 biçimine iter, ikinci turda `continuationActive` durdurur.
- **"Evet" kuralı:** hedef ancak bütün istenen maddeler tamamsa "Evet"; eksik varsa "Kısmen". Ölçüm yoksa tablo açılmaz, uydurma metrik yazılmaz. Kapsam şimdilik yalnız Antigravity; diğer platformlarda taşıyıcı doğrulanmadı ve rapora yazılır.
