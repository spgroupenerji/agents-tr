---
id: 202612022358-zcode-tetikleyici-tasiyicisi-session-start-kancasi
baslik: "ZCode'da tetikleyiciyi SessionStart kancasiyla tasima: ertelenmis sema ve iletilmeyen MCP instructions"
tarih: 2026-12-02T23:58:00+03:00
durum: aktif
tur: mimari
ust: "202612020324-yerel-arac-koprusu-ve-arac-secimi"
kaynak: "oturum"
kod: ["araclar/yerel/yerel-araclar.mjs@v202612022358","araclar/dogrula.mjs@v202612022358","araclar/test/yerel.test.mjs@v202612022358","araclar/test/dogrula.test.mjs@v202612022358",".github/workflows/dogrula.yml@v202612022358","KURULUM.md@v202612022358","platformlar.md@v202612022358","01-yuklenecekler/envanter.md@v202612022358","01-yuklenecekler/arac-rolleri.md@v202612022358"]
---

# ZCode'da tetikleyiciyi SessionStart kancasiyla tasima: ertelenmis sema ve iletilmeyen MCP instructions

**Sorun (2026-12-02 ölçümü, köprü kurulduktan sonraki ZCode oturumu):** köprü canlı (`yerel_durum` → ripwire 0.7.0, trail 0.30.5) ama model kod_ara / kapi / kontrol anlarında onu seçmiyor. Nedensel zincir: tetikleyici araç açıklamasında ve MCP `instructions` alanında (TALIMAT) → ZCode araç şemalarını erteler (bağlamda yalnız adlar; açıklama ToolSearch'ten sonra gelir) ve `instructions` modele iletilmez (oturum bağlamında yok) → karar anında tetikleyici görünmüyor → yerleşik Read/Grep/Bash seçiliyor. Code-mode modülünün (`araclar.mjs`) hiçbir çalışma anı yüzeyi yoktu. Oturum kanıtı: ajanın ilk çağrıları Read + Bash; köprü yalnız soru köprü hakkında olduğu için çağrıldı.

**Karar:**
- Tetikleyici tek kaynakta kalır (`TALIMAT`, köprü); taşıyıcı platforma göre seçilir: şemayı tam gönderen platformda MCP `instructions` ve araç açıklamaları, ZCode'da `SessionStart` kancası (`hooks.events.SessionStart` → `yerel-araclar.mjs --talimat`, `hooks.enabled: true`). Kancaya özgü tek satır ertelenmiş şemanın ToolSearch ile nasıl yükleneceğini söyler; metin kopyalanmaz, anayasa ve kural dosyasına yazılmaz (202612020324 kararının "araç yüzeyi" ilkesi korunur).
- TALIMAT karar anlarını sayar (harita, cagri, kod_ara, etki, kapi, kontrol, not) ve code-mode modülünün mutlak file URL'sini taşır (modül yolu çalışma anında çözülür); böylece code-mode yüzeyi görünür oldu.
- `dogrula --cevre` ZCode'da kanca girdisini denetler: `hooks.enabled`, `process` tipi, mutlak komut, betiğin MCP girdisiyle aynı kalıcı kopya olması ve `--talimat`. CI `--talimat`'ı boş olayla çalıştırır.
- Bloklayan commit kapısı (pre-commit ya da PreToolUse) **kurulmadı**: `ripwire --test-gate` geçiş/kalıcı vermez (çalıştırılacak testleri ve kapsanmayan etkiyi listeler; çıkış 4 = test ya da kapsanmayan etki var), `trail check` için ihlal çıkış kodu belgelenmemiş, ZCode `PreToolUse` eşleyicisi komut metniyle değil araç adıyla eşleşir. Yanlış bloklama riski nedeniyle alınmadı; commit anında kararı hatırlatan, bloklayan bir kapı ileriye açık iştir.
- CI kırmızıydı (13e3894: Linux ve macOS'ta 4 iş): `dogrula.test.mjs` fixture'ları Windows yolları taşıyordu. Fixture'lar çalışılan işletim sisteminin köküne göre kuruldu; denetim mantığı değişmedi.

**Ölçülen:** ZCode kılavuzu 0.3.0 (diagnosing-hooks): `hooks` kök alanı, `enabled: true` zorunlu, `process` tipi (`command` + `args`), SessionStart eşleyicisi `startup|clear|compact` (ZCode'un resmî Tripo eklentisiyle aynı; `resume` bilinçli dışarıda), `additionalContext` modele enjekte edilir; Tripo eklentisinin SessionStart kancası aynı biçimde bu oturumda modele ulaştı. `ctx_execute` içinden `import('file:///…/araclar.mjs')` çalışıyor (10 dışa aktarım). `ripwire <dir> --test-gate` bu depoda çıkış 0 (`changed=0`, 569 ms); `trail check` "nothing to check". Antigravity ve OpenCode'da `instructions` iletimi ile eşdeğer kanca doğrulanmadı (açık).

## Kod bağı

- araclar/yerel/yerel-araclar.mjs
- araclar/dogrula.mjs
- araclar/test/yerel.test.mjs
- araclar/test/dogrula.test.mjs
- .github/workflows/dogrula.yml
- KURULUM.md
- platformlar.md
- 01-yuklenecekler/envanter.md
- 01-yuklenecekler/arac-rolleri.md
