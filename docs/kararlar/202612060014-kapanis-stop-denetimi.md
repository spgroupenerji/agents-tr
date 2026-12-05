---
id: 202612060014-kapanis-stop-denetimi
baslik: "Kapanış denetimi: Antigravity Stop kancası ve §2.8 yapı denetçisi"
tarih: 2026-12-06T00:14:00+03:00
durum: aktif
tur: kapanis-formati
kaynak: "Antigravity oturum DB'si (gen_metadata) + transcript + kullanıcı talimatı"
kod: ["AGENTS-tr.md@v202612060014","AGENTS-en.md@v202612060014","README.md@v202612060014","KURULUM.md@v202612060014","01-yuklenecekler/arac-rolleri.md@v202612060014","araclar/kapanis-denetle.mjs","araclar/dogrula.mjs"]
---

# Kapanış denetimi: Antigravity Stop kancası ve §2.8 yapı denetçisi

**Sorun:** Antigravity global kuralı (`~/.gemini/AGENTS.md` v202612051919) oturum bağlamına yükleniyordu; `gen_metadata` 1.264.162 karakterlik kayıtta §2.8 ilk kopya %9,4'teydi. Buna rağmen model finalde dört bölümü ve tabloyu uygulamadı: "Senden gereken / Hedef karşılandı mı / Nasıl ulaştım / Fırsat notu" üretti, "Evet" derken GitHub etiketlerinin 403 ile eksik olduğunu yazdı. Sorun kuralın yokluğu değil, uzun bağlamda talimat seyrelmesi ve kapanışta zorlayıcı taşıyıcı olmamasıydı.

**Karar:**
- **Stop kancası:** Antigravity `Stop` olayı `~/.gemini/config/hooks.json` içinde tanımlanır; `transcriptPath` ile son `PLANNER_RESPONSE` okunur. Kanca yalnız `executionNum` ≥ 10 olan karmaşık kapanışta çalışır; `continuationActive` true ise durmaz.
- **Denetçi:** `araclar/kapanis-denetle.mjs` dört bölümün varlığını/sırasını, ölçüm tablosunun toplam satırını, tablo veri satırı sınırını (8) ve tablo dışı 12 satır sınırını denetler. Uymayan raporu `{decision:"continue", reason:"..."}` ile **bir kez** §2.8 biçimine geri iter; ikinci turda `continuationActive` durdurur.
- **§2.8 netleştirmesi:** "Evet" yalnız tüm istenen maddeler tamamsa; eksik varsa **Kısmen**. Ölçüm yoksa tablo açılmaz; uydurma metrik yazılmaz.
- **Kapsam:** İlk aşama yalnız Antigravity. ZCode, OpenCode ve DSH'de kapanış taşıyıcısı yoktur; rapora "taşıyıcı doğrulanmadı" yazılır.

**Alternatifler ve elenenler:**
- Yalnız kural metnini güçlendirmek: 1,26 MB bağlamda yumuşak kuralın tutmadığı ölçüldü; reddedildi.
- Her turda `PostInvocation` ile hatırlatma: her istekte token maliyeti ve gürültü; Stop kancası yalnız kapanışta çalışır.
- Platformun final yanıtını yeniden yazması: Antigravity'de doğrudan final metni düzenleme alanı yok; `Stop` + `continue` tek geçerli yol.
- Tüm platformlara aynı anda taşıyıcı: ZCode/OpenCode/DSH kanca şemaları doğrulanmadı; Antigravity ile başlanır.

**Risk ve geri alma:** Kanca yapılandırması yedeklenir; `hooks.json` içindeki `agents-tr-kapanis` girdisi silinerek geri alınır. Denetçi yalnız okur, rapor metnini loglamaz; log üst veridir. Basit yanıtlar `executionNum` eşiği altında etkilenmez; döngü `continuationActive` ile kesilir.

**Kanıt:** Gerçek Antigravity transcript'i (`5d12f4eb…`) denetçide `decision: continue` verdi; uyumlu TR/EN örnekler `allow`; `node --test araclar/test/kapanis-denetle.test.mjs` 9/9. Hook dosyası `~/.gemini/config/hooks.json`; canlı IDE tetiklemesi kurulum sonrası Antigravity görevinde doğrulanır.
