# Kurulum ve platform kararları

2026-11-14 – 2026-12-06 arasında tek tek tutulan kurulum, tarayıcı ve araç seçimi kararlarının özeti. Ayrıntılı eski kayıtlar git geçmişinde durur; güncel davranış bu özet ve depodaki belgelerle yönetilir.

## Kurulum kapsamı

- **Yalnız çalışılan platform kurulur.** Varsayılan kapsam etkin platformdur; çoklu kurulum açıkça istenirse yalnız makinede kurulu platformlara yazılır (2026-11-27).
- **Tek kaynak yayın:** `llms.txt`, `llms-full.txt` ve GitHub Pages çıktısı `araclar/llms-uret.mjs` ile üretilir, CI doğrular. Kurulum yöntemi platformun önerisine bırakılır; sarmalayıcı ve devre dışı sınırlarında bağlayıcıdır (2026-11-25).
- **01 sürekli aktif, 02 proje bazlı.** `01-yuklenecekler/` bütün kurulu ajanlarda açık ve yüklüdür. `02-proje-yuklenecekler/` yalnız kullanıcının seçtiği proje araçları içindir; kurulum ve güncelleme bu dizine bakmaz, kullanıcı ayrıca komut verirse kurulur (2026-12-06).
- **Kategori/pasif aç-kapa kaldırıldı.** Ayrı kategori dosyası, `kategori.mjs`, platform varsayılanları ve ilgili testler silindi; bütün 01 kümesi tek sürekli aktif birleşimdir (2026-12-06).
- **03 ve 04 kurulmaz.** `03-denenecekler/` ve `04-alternatifler/` kurulum/güncelleme sırasında okunmaz; yalnız silme eşleşmesi için ad listeleri okunur. Silme; plana yazılan ve bu adlarla eşleşen MCP girdilerini, hook'ları ve becerileri, ayrıca envanter dışı kullanıcı kayıtlarını kapsar. Önce yedek alınır; `.env`, kullanıcı verisi ve çalışma dosyaları korunur (2026-12-03).
- **jev-ultrafast Chrome DevTools destek aracıdır.** MCP girdisi yoktur, tek başına çalıştırılmaz; yalnız `BU_CDP_URL` ile denetçinin açtığı Chrome örneğine bağlanır (2026-12-03).

## Tarayıcı katmanı

- **İnce sarmalayıcı.** `araclar/tarayici/sarmala.mjs` açılışta tarayıcı başlatmaz; `tarayici.json` ayarını chrome-devtools-mcp bayraklarına (`--executablePath`, `--isolated`/`--userDataDir`, `--browserUrl`) çevirir. Tarayıcı ilk araç çağrısında açılır (2026-11-27).
- **Portlar ayrıldı.** Chrome 9222–9228; köprüler ajan başına DSH 9232–9235, ZCode 9236–9239, Antigravity 9240–9243, OpenCode 9244–9247; kimliksiz oturumlar 9248–9260. Ajan kimliği `env.TARAYICI_AJAN` ile verilir (2026-12-02).
- **Ölçülen davranış:** Chrome 153 boş portta yalnız `127.0.0.1` dinler, IPv4 doluysa `[::1]`e düşer; aynı profille ikinci başlatma 61 ms'de çıkış kodu 21 ile açık örneğe devredilir; Chrome 136 ve üzeri varsayılan veri dizininde `--remote-debugging-port`u yok sayar (developer.chrome.com, 2025-03-17).
- **Denetçi iki adresi de yoklar** ve köprüyü sağlıklı örneğe yönlendirir; aynı anda ikinci örneği açmayı kayıt dosyası kilidi engeller; kullanıcının elle açtığı örnek `kapat` ile kapatılmaz (2026-12-02).
- **Tek paylaşımlı Chrome, kullanıcının kendi profiliyle** çalışır; izole profil yoktur, girişler paylaşılır. Ajan yalıtımı sayfa düzeyindedir: `new_page` → `pageId` → `close_page` ve arka plan sekmeleri. Sert duvar yalnız izole bağlamda olur ve girişleri kaybeder.
- **Kira sertleştirildi:** sahip `ajan-pid`; MCP çıkışında kira bırakılır; başka kiracı varken `--sahib` olmadan kapatma reddedilir; ölü PID ve eski kira budanır; `--ayri` profil adı dosya sistemi güvenlidir (2026-12-05).
- **Kurulumda Chrome seçimi zorunlu sorudur**; `dogrula --cevre` `tarayici.json`u, ayrılan Chrome'u ve platformların `TARAYICI_AJAN` değerini denetler (2026-12-02).

## Yerel araç köprüsü

- **Sorun (2026-12-02 ölçümü):** ripwire, Trail-Code ve serena işlevsel olmasına karşın seçilmiyordu; rol haritası çalışma anında yüklenmiyor, ripwire'ın MCP yüzeyi yoktu, Trail grafsız projede 0 araç listeliyordu.
- **Tetikleyici araç yüzeyine taşındı:** tek yerel MCP köprüsü `yerel_durum`, `ripwire` ve `trail` araçlarını sunar; "ne zaman" cümlesi MCP `instructions` ve araç açıklamalarındadır, anayasa araç adı taşımaz. Ayrı `trail mcp` girdisi yoktur.
- **Çıktı kısaltılır**, `tam: true` tam çıktı verir. `ripwire --test-gate` çıkış 4'ü bulgu sayısıdır, hata değil. Code-mode aynı işlevleri `araclar/yerel/araclar.mjs` üzerinden betik içinden çağırır.
- **ZCode taşıyıcısı `SessionStart` kancasıdır:** ZCode araç şemalarını erteler ve MCP `instructions` alanını modele iletmez; kanca `--talimat` ile yalnız ertelenmiş şemanın ToolSearch ile yüklenmesini söyler. Kanca girdisi `dogrula --cevre` ile denetlenir (2026-12-02).
- **Bloklayan commit kapısı kurulmadı:** `ripwire --test-gate` geçiş/kalıcı sonucu vermez, `trail check` ihlal çıkış kodu belgelenmemiştir ve ZCode `PreToolUse` eşleyicisi araç adıyla eşleşir. Yanlış bloklama riski nedeniyle commit anında hatırlatan bloklamayan yol seçildi.
- **Read protokolü:** dosya okuma ve aramada Bash yerine Read/Grep/ripwire/trail; Edit öncesi Read, Bash ya da dış değişiklik sonrası tekrar Read. Bash ile okunan dosya Edit'in okuma kaydını oluşturmaz. 100 istek/300K bağlamda durup handoff istenir (2026-12-05).

## Denetim ve ölçüm

- **`dogrula` üç mod:** `--cevre` statik uyum, `--canli` MCP el sıkışması, `--json` makine okunur rapor. Canlı mod `yerel-araclar`, `context-mode` ve `serena`yı başlatıp `initialize`/`tools/list` ister; chrome-devtools tarayıcı açacağı için dışarıdadır. `--canli` isteğe bağlıdır (2026-12-03).
- **Statik denetim** `--agent` kuralını sunucu bazında uygular; anayasa boyutunu (24.000 kod noktası), dağıtılan köprü kopyasının SHA-256 eşitliğini ve beceri sayılarını raporlar.
- **Canlı denetim gerçek bir hatayı yakaladı:** Antigravity `context-mode` girdisindeki `--agent antigravity` statik denetimden geçiyor, canlıda `Project source --agent is missing` ile düşüyordu (2026-12-03).
- **Kullanım ölçümü dışarıda:** `araclar/olcum.mjs` platform oturum kayıtlarını salt okur; ajan döngüsünde çağrılmaz. Köprü her çağrıyı `~/.agents/agents-tr/kullanim/yerel-araclar.jsonl` dosyasına üst veri olarak yazar (2026-12-05).
- **Ölçülen tablo (ZCode, 2026-11-29 – 12-05):** 280 tur, 19'u ≥100 istek; Edit 2.391 çağrı/199 hata (95 dosya okunmadı, 74 okuma sonrası değişti); Bash 4.973 komut, %78'i okuma/arama; serena 0; 4 manuel compaction. Sonuç: Read protokolü ve 100/300K eşiği.
