---
id: 202612051847-arac-dengesi-olcum-ve-kira
baslik: "Araç dengesi: dış ölçüm, Read protokolü, Chrome kira sertleştirmesi ve DSH varsayılan seti"
tarih: 2026-12-05T18:47:00+03:00
durum: aktif
tur: arac-dengesi
kaynak: "kullanıcı talimatı + ZCode db.sqlite ölçümü + agy ikinci görüşü"
kod: ["README.md@v202612051847","KURULUM.md@v202612051847","01-yuklenecekler/envanter.md@v202612051847","01-yuklenecekler/arac-rolleri.md@v202612051847","01-yuklenecekler/kategoriler.md@v202612051847","araclar/olcum.mjs","araclar/platform-varsayilanlari.mjs","araclar/yerel/yerel-araclar.mjs","araclar/tarayici/cekirdek.mjs","araclar/tarayici/sarmala.mjs"]
---

# Araç dengesi: dış ölçüm, Read protokolü, Chrome kira sertleştirmesi ve DSH varsayılan seti

**Sorun:** Kurulum protokolü araçları doğru kuruyor, ancak çalışma ajanı `serena`, `context-mode` ve köprüyü beklenen anda seçmiyor; uzun turlar bağlamı şişiriyor ve Edit tekrar ediyor. Ölçüm yalnız kurulum el sıkışmasıydı; kullanım davranışı ölçülmüyordu.

**Ölçülen (ZCode `db.sqlite`, 2026-11-29–12-05):**
- 280 turn, 19'u ≥100 model isteği; en büyük istek 788.764 token, ortalama 233.502.
- Edit 2.391 çağrı, 199 hata; hataların 95'i "dosya okunmadı", 74'ü "okuma sonrası değişti". Kök neden `oldString` değil, Read-state.
- Bash 4.973 komut; 3.398 okuma + 507 arama (~%78); 6,9 MB çıktı. Ajan dosyayı Bash ile okuyunca Edit'in okuma kaydı oluşmuyor.
- context-mode 124, context7 11, köprü 67, **serena 0**.
- 4 compaction, tamamı manuel; en büyük öncesi 667.449, sonrası 6.473 token.

**Karar:**
- **Ölçüm dışarıda:** `araclar/olcum.mjs` platform oturum kayıtlarını salt okunur okur (ZCode, OpenCode, Antigravity kısmi, köprü JSONL); ajan döngüsünde çağrılmaz. Köprü her `ripwire`/`trail` çağrısını üst veri olarak `~/.agents/agents-tr/kullanim/yerel-araclar.jsonl` dosyasına yazar.
- **Read protokolü:** `TALIMAT` dosya okuma/aramada Bash yerine Read/Grep/ripwire/trail, Edit öncesi Read ve Bash/dış değişiklik sonrası tekrar Read kuralını taşır; 100 istek/300K bağlam eşiğinde dur/handoff ister.
- **Chrome kira:** sahip `ajan-pid`; MCP çıkışında yalnız kira bırakılır; başka kiracı varken `--sahib` olmadan kapatma reddedilir; ölü PID ve eski `chrome-devtools` kirası budanır; `--ayri` profil adı dosya sistemi güvenli.
- **Platform varsayılanı (2026-12-06'da güncelliğini yitirdi → `202612060729-surekli-aktif-ve-proje-dizini`):** DSH 0.1.2-rc.1 şemaları her istekte tam gönderdiği için varsayılan set `context7` + `yerel-araclar`; Chrome, serena, context-mode ve ofis görev anında `ac` ile açılır. `platform-varsayilanlari.mjs` tek kaynaktır; `dogrula` fazla açık sunucuyu uyarı olarak bildirir.
- **Serena:** `kod-gorev` (pasif) görev aracına taşındı; varsayılan çağrı hedefi değildir.
- **Sürüm:** chrome-devtools-mcp 1.15.0 (npm güncel kararlı) depo varsayılanı, envanter ve README ile hizalandı.

**Alternatifler ve elenenler:**
- SessionStart kancasına oturum kimliği yazıp `yerel_durum` ile bütçe ölçmek: kısa süreç, eşzamanlı dosya yarışı ve modelin kendiliğinden çağırmaması nedeniyle reddedildi.
- `sarmala.mjs` içinde `pageId` allowlist proxy'si: durumlu JSON-RPC ayrıştırma, yeniden bağlanmada kayma ve `resize_page` gibi pencere düzeyi işlemleri kapatmaması nedeniyle ilk adım yapılmadı; sert yalıtım `--ayri` ile.
- Araçları "sık kullan" hedefi: bağlamı büyütür; doğru ölçüt karar anında doğru araç.

**Risk ve geri alma:** Davranış değişiklikleri tek commit'te; `git revert` ile geri alınır. DSH'de kapatılan sunucular `node ~/.agents/agents-tr/kategori.mjs ac <kategori>` ile geri açılır. Chrome kira değişikliği eski `chrome-devtools` kirasını temizler; elle açılan örnek hiçbir zaman kapatılmaz. Ölçüm betiği yalnız okur; veri üretmez.

**Kanıt:** `npm test` 88/88; `node araclar/olcum.mjs --gun 7` ZCode/OpenCode/Antigravity/DSH bölümlerini üretir; `node araclar/dogrula.mjs` ve `--cevre` yayın sonrası çalıştırılır.
