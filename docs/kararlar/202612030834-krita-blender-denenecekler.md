---
id: 202612030834-krita-blender-denenecekler
baslik: "krita-cli ve blender-skills denenecekler'e taşındı, krita-ai-diffusion aday havuza eklendi"
tarih: 2026-12-03T08:34:00+03:00
durum: aktif
tur: katalog
kaynak: "kullanıcı talimatı"
kod: ["README.md@v202612030834","KURULUM.md@v202612030834","01-yuklenecekler/README.md@v202612030834","01-yuklenecekler/linkler.md@v202612030834","01-yuklenecekler/envanter.md@v202612030834","01-yuklenecekler/arac-rolleri.md@v202612030834","03-denenecekler/README.md@v202612030834","03-denenecekler/linkler.md@v202612030834"]
---

# Krita ve Blender araçları denenecekler havuzuna taşındı

**Sorun:** `krita-cli` ve `blender-skills` zorunlu katalogda "Uygulama araçları" bölümünde duruyordu; kullanıcı ikisini denenecekler havuzuna taşımayı ve `Acly/krita-ai-diffusion` aracını da aynı havuza eklemeyi istedi.

**Doğrulama:** `Acly/krita-ai-diffusion` GitHub API ile 2026-12-03'te doğrulandı: Krita için üretken yapay zekâ eklentisi, GPL-3.0, etkin (son push 2026-12-03), ~11 bin yıldız; Krita 5.2+, release ZIP'i Tools ▸ Scripts ▸ Import Python Plugin ile kurulur, yerel üretim ComfyUI arka ucu ve ≥6 GB VRAM ister.

**Karar:**
- `krita-cli` ve `blender-skills` zorunlu katalogdan ve envanterden çıkarıldı; `03-denenecekler/README.md` "4. Hazır Uygulama ve Servisler" bölümüne çıkarma notu ve kurulum ipucuyla eklendi. `krita-ai-diffusion` aynı bölüme aday olarak eklendi; `03-denenecekler/linkler.md` aynı sırayı taşır.
- Envanter kurulum tablosundan #36 ve #53 satırları silindi; numaralar başka araca verilmedi.
- "Kullanım Profili" tablosunda "Uygulama araçları" nadir sütunu `inkscape, mcp-for-blender` olarak kaldı; Tarım ve Enerji nadir sütunlarından `krita` ve `blender-skills` çıkarıldı.
- `KURULUM.md` varsayılan açık görsel/veri grubu `(inkscape, blender, geo-mcp, mcp-gsc)` oldu; `arac-rolleri.md` yüzey ölçümünden krita satırı çıkarıldı ve tam şema 84 KB'den ≈62 KB'ye indirildi. `mcp-for-blender` zorunlu katalogda kaldı.

**Ölçülen:** Zorunlu katalog 50 URL / 14 bölüm: sık 31, ara sıra 5, nadir 14. Denenecekler 50 URL. Envanter 51 kurulum satırı. `node araclar/dogrula.mjs` ve `npm test` geçti.

**Alternatifler:**
- İki aracı katalogda bırakmak: kullanıcı "deneneceklere taşı" dedi; reddedildi.
- `krita-ai-diffusion` aracını zorunlu envantere almak: kullanıcı denenecekler havuzunu işaret etti; aday havuzda tutuldu.
- `mcp-for-blender` aracını da çıkarmak: kullanıcı yalnız `blender-skills` becerisini saydı; Blender MCP köprüsü zorunlu katalogda bırakıldı.

**Sonuç ve geri alma:** İki araç zorunlu kurulumdan çıktı, bağlantıları ve kurulum ipuçları denenecekler havuzunda korundu; yeni aday bağlantısı eklendi. Geri alma, bu commit'i geri almaktır.

## Kod bağı

- README.md
- KURULUM.md
- 01-yuklenecekler/README.md
- 01-yuklenecekler/linkler.md
- 01-yuklenecekler/envanter.md
- 01-yuklenecekler/arac-rolleri.md
- 03-denenecekler/README.md
- 03-denenecekler/linkler.md
