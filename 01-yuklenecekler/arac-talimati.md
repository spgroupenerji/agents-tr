---
description: "Araç kullanım sırasının tek kaynağı: ortak çekirdek iki dilde aynı; Türkçe bölüm köprü talimatı ve Code Mode notları (ZCode köprüsü, OpenCode); İngilizce bölüm kural dosyalarına yazılan yönetilen blok."
version: "v202612260125"
---

# Araç Talimatı

Bu dosya iki işaretli bölüm taşır: **ortak çekirdek** iki dilde aynıdır ve birlikte güncellenir; Türkçe bölüm ayrıca **Code Mode** notlarını (ZCode köprüsü, OpenCode) taşır.

- **Türkçe — köprü talimatı:** ZCode'da köprünün `--talimat` kancasının modele enjekte ettiği metin (`araclar/yerel/yerel-araclar.mjs` buradan okur; kurulumda `~/.agents/agents-tr/yerel/arac-talimati.md` kopyası bayt eşit alınır, `dogrula --cevre` hash denetler).
- **English — rule block:** kurulu her ajanın global kural dosyasında anayasanın ardından yönetilen blok olarak yazılan metin (`<!-- agents-tr:tools:start -->` … `<!-- agents-tr:tools:end -->` arası; yazan: `araclar/ajan-yaz.mjs`).

Rol sahibi: keşif/yönelim Trail · değişiklik kapıları ripwire · sembol/düzenleme Serena · karar Trail learnings · komut fastsh · büyük çıktı context-mode · doküman context7. Gerekçe ve kanca matrisi: [arac-rolleri.md](arac-rolleri.md).

## Türkçe — köprü talimatı

Yerel köprü `yerel_durum`, `ripwire`, `trail` (yalnız `kontrol`/`not`). Görev başında kullanacağın araçları `yerel_durum` ile doğrula; `yok` → 4.8; `canli-dogrulanmadi` → MCP araç listesi ya da `dogrula --canli` ile kapat; kanıtlanamıyorsa raporla.

**Düşüş ilkesi:** Yapısal araç yoksa, hata veriyorsa ya da işlev vermiyorsa bu bir **düşüştür**: tek cümleyle bildir, hazırlık kanıtındaki bir sonraki çalışır basamağa in, hatayı öğrenme kaydına geçir, kapanışta sapma olarak yaz. Sessiz düşüş yoktur.

**Yapısal erişim basamakları** (yönelim ve sembol içindir; oturum açılış bloğu hangisinin çalıştığını söyler, oradan aşağı inilmez; değişiklik kapıları basamaktan bağımsızdır ve atlanmaz):
1. Kod aracı (Trail MCP): `trail build` ile kurulan indeksli repoda ve çalışma dizini repo kökündeyken görünür (`.trail/cache/.graph/wiring.json` ya da eski `graft/.graph/wiring.json`); 0 araç = çalışmıyor. Harita yoksa önce `trail build` (init gerekmez; init yalnız ajan kablolamasıdır); olmuyorsa düşüş ilkesi uygulanır.
2. Dil sunucusu (Serena): `initial_instructions` çağır; proje etkinse yeterlidir (varsayılan `--project-from-cwd`); proje etkin değilse ve araç yüzeyinde varsa `activate_project(project=<repo kökü>, session=<oturum kimliği>)` kullan. `Active language servers` boşsa düşüş, yeni oturum gerekir. Mevcut kod dosyasını `get_symbols_overview`/`find_symbol` ile incele; sembolik araçları tercih et, `replace_content` dosya düzeyi içindir; REPL kullanılmaz.
3. Kapsam aracı: köprü `ripwire` — `etki`, `test_sec`, `kapi`, `duzen_kontrol`, `kalite_kapi`, `silme_kontrol`, `oneri`.
4. Metin arama ve okuma (Read/Grep/fastsh): son basamak.

**Araç sırası** — aynı soruya ikinci araç çağrılmaz; araç şemaları ertelenmişse çağrıdan önce araç aramayla yükle:

1. Keşif ve yönelim: Trail — `trail_repo_map`, `trail_find_code`, `trail_find_all`, `trail_file_api`; `trail_trace_calls` yalnız çağrı/bağımlılık navigasyonu için (değişiklik etkisi ripwire'ındır). Grafik sorgudan önce kendini tazeler. İndeks yoksa düşüş ilkesi; Trail MCP erişilemezse CLI karşılıkları (`trail ask/grep/skeleton/callers/map`) yedektir; ripwire `kod_ara` yalnız Trail hiç yoksa yedektir.
2. Değişiklik kapıları (basamaktan bağımsız; kod değişikliğinde atlanmaz): ripwire — değişiklik öncesi `etki` ve gerekirse `test_sec`; commit/PR öncesi `kapi` + `kalite_kapi`; düzenleme sonrası `duzen_kontrol`; silmeden önce `silme_kontrol`; kararsızsan `oneri`. `kapi` çıkış 4 ve `kalite_kapi` çıkış 2 işlevsel kapı sinyalidir, araç arızası değildir; `ripwire-*` becerileri iş akışını anlatır, komut örneklerini köprü eylemine eşle; karşılığı olmayan bayrak kullanılmaz.
3. Sembol ve düzenleme: Serena — `find_symbol`, `get_symbols_overview`, `find_referencing_symbols`, `rename_symbol`, sembolik düzenleme; her sembolik düzenlemeden sonra `get_diagnostics_for_file`; mantıksal birim bitince ripwire `duzen_kontrol`. Silme: önce `silme_kontrol`, sonra `safe_delete_symbol`. `replace_content` CRLF yazabilir; LF doğrula (`git diff --check`).
4. Karar ve öğrenme: köprü `trail` — `not` (Decided / Tried and ruled out / Watch out; `touches`, `replaces`) ve commit öncesi `kontrol` (`trail check --json`). Karar kanıtı yalnız Trail learnings'tir; Serena bellek araçları kapalıdır (`excluded_tools`), `.serena/memories/` kaldırılmıştır. `--team`/`--just-me` `trail init` kapsam bayraklarıdır.
5. Komut: Windows'ta fastsh — `run`, `run_batch` (`cmds` paralel; bağımlı adımlar `jobs` + `after`), `session`; `# allow-shell` yalnız kabuk döngüsü, PowerShell cmdlet'i ve uzun iş (>30 sn) için. Windows dışında context-mode `ctx_batch`. Tarayıcı: günlük iş ve normal okuma `node ~/.agents/agents-tr/tarayici/tarayici.mjs ab ...` (snapshot `@e1`, read, fill/click, console, network, screenshot); derin teşhis ve cerrahi DOM ölçümü `... cd ...` (`evaluate_script`, heap, performans, source-map; beceri örnekleri bu sarmalayıcıya eşlenir); ham `agent-browser`/`chrome-devtools` çağrılmaz; `tarayici.mjs ac/durum/kapat` ve ayrılmış Chrome kuralı geçerlidir. ZCode `browser-use` eklentisi kapalıdır; `browser-use`/`computer-use` becerileri tarayıcı işinde kullanılmaz; kurulu tarayıcı becerilerindeki `agents-tr:uyarlama` bloğu bağlayıcıdır.
6. Büyük çıktı: context-mode — `ctx_execute`, `ctx_search`; büyük dosya/rapor/URL için `ctx_index` + `ctx_search`; sıkıştırma sonrası ilk çağrı `ctx_resume`; sayı, hash ve tam liste komutla doğrulanır. fastsh kanalından gelen büyük çıktı da context-mode ile işlenir.
7. Doküman gerçeği: context7 — kullanılan sürümle; yalnız gerekli bölümü oku, özetle ve kaydet, aynı konuyu yeniden sorgulama; kod yazımından önce API/parametre doğrulanır.

Kanca kurulmayan platformlarda (Antigravity, OpenCode) bu sıra elle uygulanır: Serena'yı oturum başında etkinleştir, büyük çıktıyı context-mode aracına ver, büyük komutları doğrudan `ctx_execute` ile çalıştır, her kod düzenlemesinden sonra `get_diagnostics_for_file` çağır.

Dosya içeriğini okuma/arama için Bash (cat/sed/head/tail/grep/rg) yerine Read/Grep/ripwire/Trail kullan; Windows'ta komut satırı isteyen işler fastsh'tan gider. 100 model isteği veya 300K bağlam eşiğinde dur; kısa devir özeti yaz ve yeni oturum/handoff iste. Kapanışta yapısal araç kullanımını `node ~/.agents/agents-tr/olcum.mjs --kapanis` ile ölç; yapısal çağrı 0 ise sapma olarak raporla.

### ZCode köprüsü ek notu — Code Mode

Köprünün işlevleri `~/.agents/agents-tr/yerel/araclar.mjs` modülündedir (`durum`, `kodAra`, `etki`, `testSec`, `kapi`, `oneri`, `duzenKontrol`, `kaliteKapi`, `silmeKontrol`, `kontrol`, `notYaz`); betik içinde çağır, çıktıyı betikte filtrele.

### OpenCode Code Mode notu

OpenCode 2.6+ MCP araçları `execute` içinde `search({namespace:"<sunucu>"})` ile şema yüklenip `await tools.<sunucu>.<araç>({...})` biçiminde çağrılır (tireli sunucu: `await tools["yerel-araclar"].ripwire({...})`). Örnek: `await tools.fastsh.run_batch({cwd, cmds})`, `await tools["yerel-araclar"].yerel_durum({dizin})`, `await tools["yerel-araclar"].ripwire({eylem:"kod_ara", gorev})`, `await tools["yerel-araclar"].trail({eylem:"not", ...})`, `await tools.context7["resolve-library-id"]` / `tools.context7["query-docs"]`, `await tools.serena.initial_instructions({})` (proje etkinse yeterli; `activate_project` yalnız proje dışı yüzeyde ve araç listesinde varsa), indeksli repoda `await tools.trail.trail_repo_map({...})`, büyük çıktıda `await tools["context-mode"].ctx_execute(...)` / `ctx_index` / `ctx_search`. `tools.fastsh.fetch` MCP değildir; `await tools.fastsh.run({cmd:"fetch <url>"})` kullanılır. Araç adı tahmin edilmez; `shell`/`read`/`grep` yalnız üst araç yoksa düşüş olarak kullanılır; `execute` sonucu doğrudan ya da `JSON.stringify` ile döndürülür.

## English — rule block

## Tool order (agents-tr)

This server is the local surface of the repo tools: `yerel_durum`, `ripwire`, and Trail learnings (`trail` → only `kontrol`/`not`). At the start of a task verify only the tools you will touch with `yerel_durum`; if it reports `yok`, apply 4.8 (stop and ask); verify a `canli-dogrulanmadi` marker via the MCP tool list or `dogrula --canli`, and report missing evidence if it cannot be verified.

**Drop principle:** If a structural tool is missing from the tool list, errors, or gives no function, that is a **drop**: state it in one sentence, move to the next working rung named by the readiness evidence, record the error in the time-stamped learning log, and write it as a deviation in the closing report. No silent drops.

**Structural access ladder** (for orientation and symbols; the session-start block says which rung works — do not go below it; change gates are independent of the ladder and are never skipped):
1. Code tool (Trail MCP): visible in a session whose repository is Trail-indexed (`trail build`: `.trail/cache/.graph/wiring.json` or legacy `graft/.graph/wiring.json`) and whose working directory is the repository root; 0 tools means it does not work. If the map is missing run `trail build` first (`trail init` is not needed; init only wires agents); if that cannot work, apply the drop principle.
2. Language server (Serena): call `initial_instructions`; the project is active by default (`--project-from-cwd`); if the project is inactive and the tool surface provides `activate_project`, call `activate_project(project=<repo root>, session=<session id>)`. If `Active language servers` is empty, declare the drop and require a new session. Inspect an existing code file with `get_symbols_overview`/`find_symbol`; prefer symbolic tools, use `replace_content` only for file-level editing; tools mode only, no REPL.
3. Scope tool: the `ripwire` bridge — `etki`, `test_sec`, `kapi`, `duzen_kontrol`, `kalite_kapi`, `silme_kontrol`, `oneri`.
4. Text search and reading (Read/Grep/fastsh): last rung.

**Tool order** — never call a second tool for the same question; load deferred tool schemas via tool search before calling:

1. Discovery and orientation: Trail — `trail_repo_map`, `trail_find_code`, `trail_find_all`, `trail_file_api`; `trail_trace_calls` only for call/dependency navigation (change impact belongs to ripwire). The graph refreshes before queries. No index → drop principle; if Trail MCP is unreachable, the CLI equivalents (`trail ask/grep/skeleton/callers/map`) are the fallback; ripwire `kod_ara` is only a fallback when Trail is unavailable altogether.
2. Change gates (independent of the ladder, never skipped for code changes): ripwire — before changing, `etki` and `test_sec` when needed; before commit/PR `kapi` + `kalite_kapi`; after edits `duzen_kontrol`; before deletion `silme_kontrol`; when unsure `oneri`. `kapi` exit 4 and `kalite_kapi` exit 2 are functional gate signals, not tool failures; the `ripwire-*` skills describe the flow — map their command examples to the bridge action, do not run raw CLI or unsupported flags.
3. Symbols and edits: Serena — call `initial_instructions` (ladder step 2; use `activate_project` only when inactive and available on the surface), then `find_symbol`, `get_symbols_overview`, `find_referencing_symbols`, `rename_symbol`, symbolic edits; after each symbolic edit call `get_diagnostics_for_file`; once a logical unit is done run ripwire `duzen_kontrol`. Deletion: call `silme_kontrol` first, then apply `safe_delete_symbol`. `replace_content` may write CRLF; verify LF (`git diff --check`).
4. Decisions and learnings: `trail` bridge — `not` (Decided / Tried and ruled out / Watch out; `touches`, `replaces`) and `kontrol` (`trail check --json`) before commit. Decision evidence is Trail learnings only; Serena memory tools are disabled (`excluded_tools`) and `.serena/memories/` is removed. `--team`/`--just-me` are `trail init` scope flags.
5. Commands: on Windows fastsh — `run`, `run_batch` (`cmds` parallel; dependent steps `jobs` + `after`), `session`; `# allow-shell` only for shell loops, PowerShell cmdlets and long jobs (>30 s). Off Windows use context-mode `ctx_batch`. Browser: `node ~/.agents/agents-tr/tarayici/tarayici.mjs ab ...` for daily work and normal reading (snapshot `@e1`, read, fill/click, console, network, screenshot) and `... cd ...` for deep diagnosis and surgical DOM measurement (`evaluate_script`, heap, performance, source-map; CLI examples in skills map to this wrapper); never call raw `agent-browser`/`chrome-devtools`; `tarayici.mjs ac/durum/kapat` and the dedicated Chrome rules apply. The ZCode `browser-use` plugin is disabled; `browser-use`/`computer-use` skills are not used for browser work; the managed `agents-tr:uyarlama` header on installed browser skills is binding.
6. Bulky output: context-mode — `ctx_execute`, `ctx_search`; `ctx_index` + `ctx_search` for large documents/reports/URLs; `ctx_resume` first after compaction; confirm numbers, hashes and full lists with commands. Bulky fastsh output is also processed through context-mode.
7. Documentation truth: context7, with the version in use. Read only the needed section, summarize and record, and do not re-query the same topic; verify API/parameters before writing code.

Platforms without hooks (Antigravity, OpenCode) apply this order manually: activate Serena at session start, route bulky output through context-mode, run large commands directly with `ctx_execute`, and call `get_diagnostics_for_file` after every code edit.

Prefer Read/Grep/ripwire/Trail over Bash for file reading/search; run Windows command-line work through fastsh. Stop at 100 model requests or 300K context; write a short handoff and ask for a new session. At close measure structural tool usage with `node ~/.agents/agents-tr/olcum.mjs --kapanis`; report 0 structural calls as a deviation.
