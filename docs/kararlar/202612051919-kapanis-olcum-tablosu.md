---
id: 202612051919-kapanis-olcum-tablosu
baslik: "Kapanış ölçümü: 3. madde araç/tespit tablosu"
tarih: 2026-12-05T19:19:00+03:00
durum: aktif
tur: kapanis-formati
kaynak: "kullanıcı talimatı + ZCode db.sqlite ölçümü"
kod: ["AGENTS-tr.md@v202612051919","AGENTS-en.md@v202612051919","README.md@v202612051919","01-yuklenecekler/arac-rolleri.md@v202612051919","araclar/olcum.mjs"]
---

# Kapanış ölçümü: 3. madde araç/tespit tablosu

**Sorun:** Kapanış raporunun 3. maddesi tek satır toplam veriyordu; hangi aracın kaç kez çağrıldığı ve ölçülen sapma (köprü 0, Bash'te okuma, Edit hatası) aynı bakışta görünmüyordu. Kullanıcı, 10–25 saniyede okunacak tablo istedi.

**Karar:**
- `araclar/olcum.mjs --kapanis` araç başına **Araç | Çağrı | Tespit** tablosu üretir: serena, ripwire/trail köprüsü, context7/context-mode, Chrome DevTools, Bash (okuma/arama payı), Read/Edit/Write (hata ve okunmadı/değişti), Skill/ToolSearch, varsa Diğer; altında tek satır toplam (araç çağrısı, turn, model isteği, girdi token/cache, compaction).
- **Tespit** ölçümden türetilir: köprü 0 → **kaçırıldı**; Bash okuma+arama Read'den fazlaysa **Read yerine**; Edit hataları ve nedenleri; çağrı yoksa "kullanılmadı". Görev yargısı ve gerekçe ajanındır.
- §2.8: 3. madde tek cümle kanıt + tablo olur; tablo en çok 8 satır ve 12 satırlık sınıra girmez. Dört platform aynı dört soruyu kullanır; 1. madde yalnız beklenen varsa yazılır.

**Alternatif ve elenen:** Ölçümü 4. maddeye taşımak — kullanıcı metrik ile tespitin 3. maddede birleşmesini seçti.
**Risk ve geri alma:** Biçim değişikliği; `git revert` ile geri alınır, ölçüm betiği salt okur.
**Kanıt:** `node --test araclar/test/olcum.test.mjs` 11/11; canlı `--kapanis` tablo ve toplam satırını üretir.
