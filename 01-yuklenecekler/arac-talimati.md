---
description: "Araç kullanım sırasının tek kaynağı: İngilizce bölüm kural dosyalarına yazılan yönetilen blok (araç sırası ve Code Mode notları — ZCode köprüsü, OpenCode); Türkçe bölüm ZCode köprü kancasının kısa yönlendirme metni."
version: "v202612270419"
---

# Araç Talimatı

Bu dosya iki işaretli bölüm taşır: **ortak çekirdek** iki dilde aynıdır ve birlikte güncellenir; araç kullanım sırasının tek statik kaynağı İngilizce bölümdür ve her platformda kural dosyasına yazılır.

- **Türkçe — köprü talimatı:** ZCode'da köprünün `--talimat` kancasının modele enjekte ettiği hazırlık yönlendirmesi (`araclar/yerel/yerel-araclar.mjs` buradan okur; kurulumda `~/.agents/agents-tr/yerel/arac-talimati.md` kopyası bayt eşit alınır, `dogrula --cevre` hash denetler); kancanın çıktısı dinamik hazırlık satırlarıyla birlikte bu bölümü taşır, araç sırasını İngilizce bölümden yinelemez.
- **English — rule block:** araç sırasının her platformdaki tek statik kaynağı; global kural dosyasında anayasanın ardından yönetilen blok olarak yazılır (`<!-- agents-tr:tools:start -->` … `<!-- agents-tr:tools:end -->` arası; yazan: `araclar/ajan-yaz.mjs`). ZCode'da SessionStart `--talimat` kancası bu bloğu yinelemez, yalnız oturuma özgü hazırlık kanıtını ekler (compact sonrası yeniden basar); alt ajanlar kancayı almadığı için statik blok ZCode dahil zorunludur.

Rol sahibi: keşif/yönelim Trail · değişiklik kapıları ripwire · sembol/düzenleme Serena · karar Trail learnings · komut fastsh · büyük çıktı context-mode · doküman context7. Gerekçe ve kanca matrisi: [arac-rolleri.md](arac-rolleri.md).

## Türkçe — köprü talimatı

Görev başında kullanacağın araçları `yerel_durum` ile doğrula; `yok` → 4.8; `canli-dogrulanmadi` → MCP araç listesi ya da `dogrula --canli` ile kapat; kanıtlanamıyorsa raporla. Araç kullanım sırası, erişim basamakları ve düşüş ilkesi bu kural dosyasındaki `## Tool order (agents-tr)` bloğunda taşınır; burada yalnız bu oturumun hazırlık kanıtı var.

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
2. Change gates (independent of the ladder, never skipped for code changes): ripwire — before changing, `etki` and `test_sec` when needed; before commit/PR `kapi` + `kalite_kapi`; after edits `duzen_kontrol`; before deletion `silme_kontrol`; when unsure `oneri`. `kapi` exit 4 and `kalite_kapi` exit 2 are functional gate signals, not tool failures; in a directory that is not a git repository `kalite_kapi` and file-less `kapi` report `uygulanamaz` (not a deviation, not an error): run `kapi` with the changed files instead. The `ripwire-*` skills describe the flow — map their command examples to the bridge action, do not run raw CLI or unsupported flags.
3. Symbols and edits: Serena — call `initial_instructions` (ladder step 2; use `activate_project` only when inactive and available on the surface), then `find_symbol`, `get_symbols_overview`, `find_referencing_symbols`, `rename_symbol`, symbolic edits; after each symbolic edit call `get_diagnostics_for_file`; once a logical unit is done run ripwire `duzen_kontrol`. Deletion: call `silme_kontrol` first, then apply `safe_delete_symbol`. `replace_content` may write CRLF; verify LF (`git diff --check`).
4. Decisions and learnings: `trail` bridge — `not` (Decided / Tried and ruled out / Watch out; `touches`, `replaces`) and `kontrol` (`trail check --json`) before commit. Decision evidence is Trail learnings only; Serena memory tools are disabled (`excluded_tools`) and `.serena/memories/` is removed. `--team`/`--just-me` are `trail init` scope flags.
5. Commands: on Windows fastsh — `run`, `run_batch` (`cmds` parallel; dependent steps `jobs` + `after`), `session`; `# allow-shell` only for shell loops, PowerShell cmdlets and long jobs (>30 s). Off Windows use context-mode `ctx_batch`. Browser: `node ~/.agents/agents-tr/tarayici/tarayici.mjs ab ...` for daily work and normal reading (snapshot `@e1`, read, fill/click, console, network, screenshot) and `... cd ...` for deep diagnosis and surgical DOM measurement (`evaluate_script`, heap, performance, source-map; CLI examples in skills map to this wrapper); never call raw `agent-browser`/`chrome-devtools`; `tarayici.mjs ac/durum/kapat` and the dedicated Chrome rules apply. The ZCode `browser-use` plugin is disabled; `browser-use`/`computer-use` skills are not used for browser work; the managed `agents-tr:uyarlama` header on installed browser skills is binding. Always pass `cwd` explicitly (the workspace root) in every fastsh `run`/`run_batch`/`session` call: Antigravity starts stdio MCP servers in its own install directory, not in the workspace, so a call without `cwd` searches the wrong directory.
6. Bulky output: context-mode — `ctx_execute`, `ctx_search`; `ctx_index` + `ctx_search` for large documents/reports/URLs; `ctx_resume` first after compaction; confirm numbers, hashes and full lists with commands. Bulky fastsh output is also processed through context-mode.
7. Documentation truth: context7, with the version in use. Read only the needed section, summarize and record, and do not re-query the same topic; verify API/parameters before writing code.

Platforms without hooks (Antigravity, OpenCode) apply this order manually: activate Serena at session start, route bulky output through context-mode, run large commands directly with `ctx_execute`, and call `get_diagnostics_for_file` after every code edit.

Prefer Read/Grep/ripwire/Trail over Bash for file reading/search; run Windows command-line work through fastsh. Stop at 100 model requests or 300K context; write a short handoff and ask for a new session. At close measure structural tool usage with `node ~/.agents/agents-tr/olcum.mjs --kapanis`; report 0 structural calls as a deviation.

### ZCode bridge note — Code Mode

The bridge's functions live in the `~/.agents/agents-tr/yerel/araclar.mjs` module (`durum`, `kodAra`, `etki`, `testSec`, `kapi`, `oneri`, `duzenKontrol`, `kaliteKapi`, `silmeKontrol`, `kontrol`, `notYaz`); call them inside a script and filter the output within the script.

### OpenCode Code Mode note

OpenCode 2.6+ MCP tools are called from `execute` by loading schemas with `search({namespace:"<server>"})` and then `await tools.<server>.<tool>({...})` (hyphenated server: `await tools["yerel-araclar"].ripwire({...})`). Examples: `await tools.fastsh.run_batch({cwd, cmds})`, `await tools["yerel-araclar"].yerel_durum({dizin})`, `await tools["yerel-araclar"].ripwire({eylem:"kod_ara", gorev})`, `await tools["yerel-araclar"].trail({eylem:"not", ...})`, `await tools.context7["resolve-library-id"]` / `tools.context7["query-docs"]`, `await tools.serena.initial_instructions({})` (sufficient when the project is active; `activate_project` only on a project-less surface and only if present in the tool list), in an indexed repo `await tools.trail.trail_repo_map({...})`, for bulky output `await tools["context-mode"].ctx_execute(...)` / `ctx_index` / `ctx_search`. `tools.fastsh.fetch` is not an MCP tool; use `await tools.fastsh.run({cmd:"fetch <url>"})`. A tool name is never guessed; `shell`/`read`/`grep` are only fallbacks when the parent tool is absent; return the `execute` result directly or via `JSON.stringify`.
