---
id: 202612030515-canli-uyum-denetimi
baslik: "Canlı uyum denetimi: dogrula --canli, --json ve köprü/beceri/anayasa ölçümleri"
tarih: 2026-12-03T05:15:00+03:00
durum: aktif
tur: mimari
ust: "202612022358-zcode-tetikleyici-tasiyicisi-session-start-kancasi"
kaynak: "oturum"
kod: ["araclar/dogrula.mjs@v202612030515","araclar/test/dogrula.test.mjs@v202612030515","README.md@v202612030515","KURULUM.md@v202612030515","01-yuklenecekler/envanter.md@v202612030515","01-yuklenecekler/arac-rolleri.md@v202612030515"]
---

# Canlı uyum denetimi: dogrula --canli, --json ve köprü/beceri/anayasa ölçümleri

**Sorun:** `dogrula --cevre` yalnız yapılandırma metnini okuyordu; MCP sunucusunu başlatmıyor, dağıtılan köprü kopyasını depoyla karşılaştırmıyor, beceri sayısını raporlamıyor ve `AGENTS-tr.md` boyutunu ölçmüyordu. Bu yüzden `context-mode` sunucusunun Antigravity girdisindeki `--agent antigravity` değeri (2.2.4 kaynağında `UNSUPPORTED_HOSTS`) statik denetimden geçiyor, canlı çağrı ise `Project source --agent is missing` ile düşüyordu. Aynı sınıf hata — yanlış ajan kimliği, eski köprü kopyası, sessizce büyüyen beceri yüzeyi — yalnız elle ölçümle görülüyordu.

**Karar:**
- `dogrula` üç bayrak kazanır: `--cevre` (statik uyum), `--canli` (çekirdek MCP el sıkışması) ve `--json` (makine okunur rapor). `--canli` `--cevre`'yi kapsar; ikisi birlikte çalışabilir.
- Canlı denetim `yerel-araclar`, `context-mode` ve `serena` sunucularını platform başına başlatır; `initialize` + `tools/list` ister, `yerel-araclar` için `yerel_durum`, `context-mode` için `ctx_execute` çağırır. Eksik ikili uyarıdır; başlayıp hata veren sunucu çıkış kodu 1'dir. `chrome-devtools` tarayıcı başlatacağı için canlı denetim dışıdır.
- Statik denetim `--agent` kuralını sunucu bazında uygular (`context-mode` + `antigravity` yasak), `rea` açıksa uyarır, `AGENTS-tr.md` için 24.000 kod noktası sınırını, dağıtılan köprü kopyasının SHA-256 eşitliğini ve her beceri kökünün sayısı/yinelenen adlarını raporlar.
- Rapor `platformlar`, `beceri`, `kopru`, `canli`, `hatalar` ve `uyarilar` alanlarını taşır; `--json` çıktısı CI ve panel için sözleşmedir.

**Ölçülen (2026-12-03):**
- `node --test "araclar/test/*.test.mjs"`: 68/68 geçti; `dogrula.test.mjs` 12/12.
- `node araclar/dogrula.mjs --cevre --json`: Antigravity `context-mode` için `--agent antigravity` hatası; diğer platformlar temiz.
- `node araclar/dogrula.mjs --canli --json`: 12 canlı denemenin 11'i `ok`; Antigravity `context-mode` hem statik hem canlı denetimde düştü. ZCode, OpenCode ve DSH'te `context-mode` `ok`.
- Köprü kopyası 7/7 dosyada depoyla aynı; beceri sayıları `.agents/skills` 478, `.gemini/config/skills` 447, `.zcode/skills` 2; yinelenen adlar raporlandı; anayasa 22.937/24.000 kod noktası.

**Alternatifler:**
- Tam kurucu/JSON envanter: 2026-11-29 kararıyla reddedildi; bu iş yalnız okuma ve raporlama yapar.
- Platform başına ayrı denetim betiği: aynı mantığı çoğaltır; tek `dogrula` korunur.
- Canlı denetimi varsayılan yapmak: her `--cevre` çağrısını yavaşlatır ve ikili olmayan makinelerde gürültü üretir; bu yüzden opt-in.
- Sunucuya özel sürüm kaynağını dinamik okumak: kırılgan; `--agent` kuralı tarihli ve kaynaklı bir tabloda tutulur, araç sürümü değişince güncellenir.

**Sonuç ve geri alma:** Bu karar makinede Antigravity `context-mode` girdisi düzeltilene kadar `--cevre` çıkışını 1 yapar; bu beklenen ve istenen davranıştır. CI `--cevre` çalıştırmadığı için depo doğrulaması etkilenmez. Geri alma, bu commit'i geri almaktır; hiçbir yapılandırma dosyası bu iş sırasında yazılmadı.

## Kod bağı

- araclar/dogrula.mjs
- araclar/test/dogrula.test.mjs
- README.md
- KURULUM.md
- 01-yuklenecekler/envanter.md
- 01-yuklenecekler/arac-rolleri.md
