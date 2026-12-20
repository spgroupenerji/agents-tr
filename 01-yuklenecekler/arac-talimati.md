---
description: "Araç kullanım sırasının tek kaynağı: ortak çekirdek iki dilde aynı; Türkçe bölüm köprü talimatı ve yalnız ZCode köprüsüne özgü Code Mode notu; İngilizce bölüm kural dosyalarına yazılan yönetilen blok."
version: "v202612201739"
---

# Araç Talimatı

Bu dosya iki işaretli bölüm taşır: **ortak çekirdek** iki dilde aynıdır ve birlikte güncellenir; Türkçe bölümde ayrıca yalnız ZCode köprüsüne özgü **Code Mode** notu açık başlıkla durur.

- **Türkçe — köprü talimatı:** ZCode'da köprünün `--talimat` kancasının modele enjekte ettiği metin (`araclar/yerel/yerel-araclar.mjs` buradan okur; metin kopyalanmaz).
- **English — rule block:** kurulu her ajanın global kural dosyasında anayasanın ardından yönetilen blok olarak yazılan metin (`<!-- agents-tr:tools:start -->` … `<!-- agents-tr:tools:end -->` arası; yazan: `araclar/ajan-yaz.mjs`).

Kararların gerekçesi ve kanca karar matrisi: [arac-rolleri.md](arac-rolleri.md). Rol önceliği: Trail-Code (ana kod aracı) → ripwire → Serena → Trail learnings → fastsh → context-mode → context7; bu sıra çağrı sırası değil, rol önceliğidir.

## Türkçe — köprü talimatı

Bu sunucu repo araçlarının yerel yüzeyidir: `yerel_durum`, `ripwire` ve Trail öğrenmeleri (`trail` → yalnız `kontrol`/`not`). Görev başında yalnız dokunacağın araçların varlığını `yerel_durum` ile doğrula; `yok` ise 4.8 uygulanır (dur, onay iste); `canli-dogrulanmadi` işaretini MCP araç listesi ya da `dogrula --canli` ile doğrula, doğrulanamıyorsa düşen kanıtı raporla.

**Düşüş ilkesi:** Yapısal bir araç listede yoksa, hata veriyorsa ya da işlev vermiyorsa bu bir **düşüştür**: düşüşü tek cümleyle bildir, hazırlık kanıtının gösterdiği bir sonraki çalışır basamağa in, hatayı zaman etiketli öğrenme kaydına geçir ve kapanış raporunda sapma olarak yaz. Sessiz düşüş yoktur.

**Yapısal erişim basamakları** (yönelim ve sembol içindir; oturum açılış bloğu ve `yerel_durum` hangisinin çalıştığını söyler, oradan aşağı inilmez; değişiklik kapıları bu merdivenden bağımsızdır ve atlanmaz):
1. Kod aracı (Trail MCP): yalnız Trail indeksli (`graft` dizini) **ve** çalışma dizini repo kökü olan oturumda görünür; 0 araç listeliyorsa çalışmıyor sayılır (hata değildir).
2. Dil sunucusu (Serena): proje etkin ve dil sunucusu kalkmışken. Etkinleştirme iki çağrıdır: `initial_instructions` (oturum kimliğini verir), ardından `activate_project(project=<repo kökü>, session=<oturum kimliği>)`. Sonuç `Active language servers: .` (boş) ise ya da bir araç `No language servers available` derse bu oturumda çalışmıyor sayılır: düşüşü bildir, yeni oturum gerekir. Araç şemaları oturumda ertelenmişse (deferred) kullanmadan önce araç aramayla yükle. Var olan kod dosyasının düzenlemesi `replace_content` ile yapılır; ilk düzenlemeden önce proje etkinleştirilir ve `get_symbols_overview`/`find_symbol` ile incelenir. REPL kullanılmaz; araçlar tools modundadır.
3. Kapsam aracı: köprü `ripwire` — `kod_ara`, `etki`, `test_sec`, `kapi`, `duzen_kontrol`, `kalite_kapi`, `silme_kontrol`, `oneri`.
4. Metin arama ve okuma (Read/Grep/fastsh): son basamak.

Araç sırası — aynı soruya ikinci araç çağrılmaz:

1. Yönelim ve "nerede/neden": Trail MCP — repoya yabancıysan `trail_repo_map`; dosya açmadan ya da grep'ten önce `trail_find_code` (görevin öğrenmelerinin kodun üstünde yazdırır); tüm eşleşmeler gerekiyorsa `trail_find_all`; dosya arayüzü için `trail_file_api`; bir seviyeden derin çağrı zinciri `trail_trace_calls`. Trail araçları sorgudan önce grafiği otomatik tazeler; yalnız Trail indeksli repoda görünür (`trail init` + `trail build`); görünmüyorsa düşüş ilkesi uygulanır.
2. Değişiklik kapsamı: köprü `ripwire` — değişiklik öncesi `kod_ara`, etki alanı `etki`, test seçimi `test_sec` (20+ dosyada dosyasız `kapi`), commit/PR öncesi test kapısı `kapi` + kalite farkı `kalite_kapi`, düzenleme sonrası sözleşme denetimi `duzen_kontrol`, silmeden önce güvenlik kontrolü `silme_kontrol`; hangi komutun ne zaman koşacağını `ripwire-*` becerileri söyler — komut örneklerini doğrudan çalıştırma, köprü eylemine eşle; karşılığı olmayan bayrak kullanılmaz. Bu kapılar çalışan basamaktan bağımsızdır: kod değişikliğinde atlanmaz; köprü araç şemaları ertelenmişse önce araç aramayla yükle (`mcp__yerel-araclar__ripwire`).
3. Kesin sembol ve düzenleme: Serena — proje etkinleştirilir (basamak 2'deki iki çağrı), sonra `find_symbol`, `get_symbols_overview`, `find_referencing_symbols`, `rename_symbol` ve sembolik düzenleme araçları; her sembolik düzenlemeden hemen sonra `get_diagnostics_for_file` ile tanıları denetle (test/derlemeden önce); `Active language servers` boşsa düşüş ilkesi uygulanır (`serena_repl` yoktur; araçlar tools modundadır).
4. Karar ve hata kaydı: öğrenme köprü `trail` aracıyla yazılır (`not`; **Decided / Tried and ruled out / Watch out** bölümleriyle; dosya bağlantısı `touches`, eski kaydı devralma `replaces`), commit öncesi `kontrol` koşar. Trail MCP indeksi yoksa Trail'in bu repodaki yüzeyi budur; şema ertelenmişse araç aramayla yükle (`mcp__yerel-araclar__trail`).
5. Komut: Windows'ta fastsh — `run`, `run_batch`, `session`; `# allow-shell` yalnız kabuk döngüsü, PowerShell cmdlet'i ve uzun iş (>30 sn) için. Windows dışında (fastsh yok) çoklu komut için context-mode `ctx_batch`.
6. Büyük çıktı: context-mode — `ctx_execute`, `ctx_search`; büyük dosya/rapor/URL'yi tekrar okumak yerine `ctx_index` + `ctx_search`; bağlam sıkıştırıldıysa ya da oturum devam ettiyse ilk çağrı `ctx_resume`; sayı, hash ve tam liste komutla doğrulanır. Şemalar ertelenmişse araç aramayla yükle (`mcp__context-mode__ctx_execute`, `ctx_search`, `ctx_index`, `ctx_resume`, `ctx_batch`); büyük çıktı fastsh kanalından gelse de önce bağlam aracıyla işlenir.
7. Doküman gerçeği: context7 — kullanılan sürümle; yalnız gerekli bölümü oku, öğrendiğini özetle ve kaydet, aynı konuyu yeniden sorgulama. Kod yazımından önce gerekli API ve parametre doğrulanır.

Kanca kurulmayan platformlarda (Antigravity, OpenCode) bu sıra elle uygulanır: Serena'yı oturum başında etkinleştir, büyük çıktıyı context-mode aracına ver, her kod düzenlemesinden sonra `get_diagnostics_for_file` çağır.

Dosya içeriğini okuma/arama için Bash (cat/sed/head/tail/grep/rg) yerine Read/Grep/ripwire/Trail kullan; Windows'ta komut satırı isteyen işler fastsh'tan gider. 100 model isteği veya 300K bağlam eşiğinde dur; kısa devir özeti yaz ve yeni oturum/handoff iste. Kapanışta bu oturumun yapısal araç kullanımını `node ~/.agents/agents-tr/olcum.mjs --kapanis` ile ölç; yapısal çağrı 0 ise bunu sapma olarak raporla.

### ZCode köprüsü ek notu — Code Mode

Köprünün işlevleri `~/.agents/agents-tr/yerel/araclar.mjs` modülündedir (`durum`, `kodAra`, `etki`, `testSec`, `kapi`, `oneri`, `duzenKontrol`, `kaliteKapi`, `silmeKontrol`, `kontrol`, `notYaz`); betik içinde çağır, çıktıyı betikte filtrele.

## English — rule block

## Tool order (agents-tr)

1. Start of a task: verify only the tools you will touch with `yerel_durum` (local bridge); if it reports `yok`, stop and ask (constitution 4.8).
2. Orientation and "where/why": Trail-Code first — `trail_repo_map` when new to a repository, `trail_find_code` before grepping or opening files, `trail_find_all` when every occurrence is needed, `trail_file_api` for a file's API surface, `trail_trace_calls` for call chains deeper than one level. Trail refreshes the graph automatically before each query. Trail's tools appear only in repositories that carry a Trail index (`trail init` + `trail build`); if absent, the drop principle applies.
3. Change scoping: ripwire — `kod_ara` (`--for`) before a change, `etki` for blast radius, `test_sec` to choose tests (use file-less `kapi` for 20+ files), `kapi` test gate and `kalite_kapi` quality delta before a commit or PR, `duzen_kontrol` contract check after an edit, `silme_kontrol` before deleting; the `ripwire-*` skills say when — do not run their command examples directly, map them to the bridge action; flags without a bridge action are not used. These gates are independent of the working rung and are not skipped on code changes; if the bridge tool schemas are deferred, load them via tool search first (`mcp__yerel-araclar__ripwire`).
4. Exact symbols and edits: Serena — activate the project (the two calls in ladder step 2), then `find_symbol`, `get_symbols_overview`, `find_referencing_symbols`, `rename_symbol` and the symbolic edit tools; immediately after every symbolic edit call `get_diagnostics_for_file` (before tests/build); if `Active language servers` is empty, the drop principle applies. Tools mode only; no REPL.
5. Decisions and errors: record a learning through the bridge `trail` tool (`not` — Decided / Tried and ruled out / Watch out; `touches` file links, `replaces` superseded learning) and run `kontrol` before a commit. Where no Trail MCP index exists, this bridge is Trail's surface in the repo; load its schema via tool search if deferred (`mcp__yerel-araclar__trail`).
6. Commands: on Windows use fastsh `run`, `run_batch`, `session`; `# allow-shell` only for shell loops, PowerShell cmdlets and long-running tasks. Off Windows (no fastsh), use context-mode `ctx_batch` for several commands.
7. Bulky output: context-mode (`ctx_execute`, `ctx_search`); use `ctx_index` + `ctx_search` for a large document/report/URL instead of re-reading it; after compaction or resume call `ctx_resume` first; confirm numbers, hashes and full lists with a command. Load the schemas via tool search if deferred (`mcp__context-mode__ctx_execute`, `ctx_search`, `ctx_index`, `ctx_resume`, `ctx_batch`); bulky output is processed with context-mode even when it arrives via the `fastsh` channel.
8. Documentation truth: context7, with the version in use. Read only the needed section, summarize and record what you learn, and do not re-query the same topic. Verify the needed API and parameters before writing code.

On platforms without hooks (Antigravity, OpenCode) apply this order manually: activate Serena at session start, send bulky output through context-mode, and call `get_diagnostics_for_file` after every code edit.

For file reading/search prefer Read/Grep/ripwire/Trail over Bash (cat/sed/head/tail/grep/rg); commands go through fastsh on Windows. Stop at 100 model requests or 300K context; write a short handoff and ask for a new session. At close, measure this session's structural-tool usage with `node ~/.agents/agents-tr/olcum.mjs --kapanis`; if structural calls are 0, report it as a deviation.

**Drop principle:** If a structural tool is missing from the tool list, errors, or gives no function, that is a **drop**: state it in one sentence, move to the next working rung named by the readiness evidence, record the error in the time-stamped learning log, and write it as a deviation in the closing report. No silent drops.

**Structural access ladder** (for orientation and symbols; the session-start block and `yerel_durum` say which rung works — do not go below it; change gates are independent of the ladder and are never skipped):
1. Code tool (Trail MCP): visible only in a session whose repository is Trail-indexed (`graft` directory) **and** whose working directory is the repository root; an empty tool list means it does not work (not an error).
2. Language server (Serena): while the project is active and the language server is up. Activation is two calls: `initial_instructions` (returns the session id), then `activate_project(project=<repo root>, session=<session id>)`. If the result is `Active language servers: .` (empty) or a tool says `No language servers available`, it does not work in this session: declare the drop; a new session is required. If tool schemas are deferred in this session, load them via tool search before use. Edits to existing code files are made with `replace_content`; before the first edit, activate the project and inspect with `get_symbols_overview`/`find_symbol`. Tools mode only; no REPL.
3. Scope tool: the `ripwire` bridge — `kod_ara`, `etki`, `test_sec`, `kapi`, `duzen_kontrol`, `kalite_kapi`, `silme_kontrol`, `oneri`.
4. Text search and reading (Read/Grep/fastsh): last rung.
