---
id: 202612020324-yerel-arac-koprusu-ve-arac-secimi
baslik: "Yerel arac koprusu: arac secimi tetikleyicisini arac yuzeyine tasima"
tarih: 2026-12-02T03:24:00+03:00
durum: aktif
tur: mimari
ust: "202612020239-tarayici-port-semasi-ve-sayfa-sahipligi"
kaynak: "oturum"
kod: ["araclar/yerel/yerel-cekirdek.mjs@v202612020324","araclar/yerel/yerel-araclar.mjs@v202612020324","araclar/yerel/araclar.mjs@v202612020324","araclar/dogrula.mjs@v202612020324","KURULUM.md@v202612020324","01-yuklenecekler/envanter.md@v202612020324","01-yuklenecekler/arac-rolleri.md@v202612020324"]
---

# Yerel arac koprusu: arac secimi tetikleyicisini arac yuzeyine tasima

**Sorun (2026-12-02 ölçümü):** ripwire, Trail-Code ve serena işlevleri yüklenmesine karşın neredeyse hiç seçilmiyordu; context7 ve chrome-devtools ise kullanılıyordu. Neden: seçim karar anında (a) anayasadan (bilinçli araç-bağımsız; yalnız iki "currently" adı), (b) araç şemasından, (c) beceri kataloğundan beslenir; rol haritası (README, arac-rolleri.md) çalışma anında yüklenmez, ripwire'ın MCP yüzeyi yoktur, Trail grafsız projede 0 araç listeler.

**Karar:**
- Tetikleyici, anayasaya değil **araç yüzeyine** taşınır: tek yerel MCP köprüsü (`yerel_durum`, `ripwire`, `trail`) MCP `instructions` alanında ve araç açıklamalarında "ne zaman" cümlesini taşır; anayasa araç adı taşımaz.
- Kaba yüzey: ripwire (kod_ara, etki, test_sec, kapi, oneri) ve Trail (harita, cagri, kontrol, not) tek sunucuda 3 araç; ayrı `trail mcp` girdisi kaldırılır (tek yüzey). Çıktı varsayılan kısaltılır, `tam: true` tam çıktı verir; `--test-gate` çıkış 4 bulgu sayılır, hata değil.
- Code-mode: aynı işlevler `araclar/yerel/araclar.mjs` modülüyle betik içinden çağrılır (çıktı betikte filtrelenir; OpenCode code mode ve context-mode `ctx_execute` ile uyumlu).
- Kapı: `dogrula --cevre` `yerel-araclar` girdisini (kalıcı kopya, mutlak yol) denetler; CI `--kendini-dene` çalıştırır; commit öncesi `trail` (kontrol) ve `ripwire` (kapi) kuralı korunur.

**Ölçülen:** ripwire 0.7.0 `ripwire <dir> --for=...` (dizin zorunlu); `--help-task` belirsiz görevde abstain eder; trail 0.30.5 `map/callers/check/note --json`; npm `.cmd` kısayolu Windows'ta doğrudan çalışmaz, işaret ettiği JS Node ile çalıştırılır.

## Kod bağı

- araclar/yerel/yerel-cekirdek.mjs
- araclar/yerel/yerel-araclar.mjs
- araclar/yerel/araclar.mjs
- araclar/dogrula.mjs
- KURULUM.md
- 01-yuklenecekler/envanter.md
- 01-yuklenecekler/arac-rolleri.md
