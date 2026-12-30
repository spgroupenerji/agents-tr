---
description: "Araç kullanım sırasının tek kaynağı: İngilizce bölüm kural dosyalarına yazılan yönetilen blok (araç sırası ve Code Mode notları — ZCode köprüsü, OpenCode); Türkçe bölüm ZCode köprü kancasının kısa yönlendirme metni."
version: "v202612310108"
---

# Araç Talimatı

Bu dosya iki işaretli bölüm taşır: **ortak çekirdek** iki dilde aynıdır ve birlikte güncellenir; araç kullanım sırasının tek statik kaynağı İngilizce bölümdür ve her platformda kural dosyasına yazılır.

- **Türkçe — köprü talimatı:** ZCode ve Antigravity'de köprünün `--talimat` kancasının modele enjekte ettiği hazırlık yönlendirmesi ve ≤ 2 KB aktif öğrenme özeti (`araclar/yerel/yerel-araclar.mjs` buradan okur; kurulumda `~/.agents/agents-tr/yerel/arac-talimati.md` kopyası bayt eşit alınır, `dogrula --cevre` hash denetler); kancanın çıktısı dinamik hazırlık satırlarıyla birlikte bu bölümü taşır, araç sırasını İngilizce bölümden yinelemez.
- **English — rule block:** araç sırasının her platformdaki tek statik kaynağı; global kural dosyasında anayasanın ardından yönetilen blok olarak yazılır (`<!-- agents-tr:tools:start -->` … `<!-- agents-tr:tools:end -->` arası; yazan: `araclar/ajan-yaz.mjs`). ZCode ve Antigravity'de SessionStart `--talimat` kancası bu bloğu yinelemez, yalnız oturuma özgü hazırlık kanıtını ve aktif `.trail/learnings/` özetini ekler; alt ajanlar kancayı almadığı için statik blok zorunludur.

Rol sahibi: keşif/yönelim Trail · değişiklik kapıları ripwire · sembol/düzenleme Serena · karar Trail learnings · komut fastsh · büyük çıktı context-mode · doküman context7. Gerekçe ve kanca matrisi: [arac-rolleri.md](arac-rolleri.md).

## Türkçe — köprü talimatı

Görev başında kullanacağın araçları `yerel_durum` ile doğrula; `yok` → 4.8; `canli-dogrulanmadi` → MCP araç listesi ya da `dogrula --canli` ile kapat; kanıtlanamıyorsa raporla. Araç kullanım sırası, erişim basamakları ve düşüş ilkesi bu kural dosyasındaki `## Tool order (agents-tr)` bloğunda taşınır; burada yalnız bu oturumun hazırlık kanıtı var.

## English — rule block

## Tool order (agents-tr)

This server is the local surface of the repo tools: `yerel_durum`, `ripwire`, and `trail` (`oku`, `kontrol`, `not`, `harita`, `ara`, `hepsi`, `sembol`, `cagri`; warm in-process graph with automatic CLI fallback and explicit `dizin`). At the start of a task verify only the tools you will touch with `yerel_durum`; if it reports `yok`, apply 4.8 (stop and ask); verify a `canli-dogrulanmadi` marker via the MCP tool list or `dogrula --canli`, and report missing evidence if it cannot be verified.

**Drop principle:** If a structural tool is missing from the tool list, errors, or gives no function, that is a **drop**: state it in one sentence, move to the next working rung named by the readiness evidence, record the error in the time-stamped learning log, and write it as a deviation in the closing report. No silent drops.

**Structural access ladder** (for orientation and symbols; the session-start block says which rung works — do not go below it; change gates are independent of the ladder and are never skipped):
1. Code tool (bridge `trail`): `harita`, `ara`, `hepsi`, `sembol`, `cagri` on any Trail-indexed repository (`trail build`: `.trail/cache/.graph/wiring.json` or legacy `graft/.graph/wiring.json`) by passing `dizin`; no separate `trail mcp` server exists. If the map is missing run `trail build` first (`trail init` is not needed; init only wires agents); if that cannot work, apply the drop principle.
2. Language server (Serena): call `initial_instructions`; the project is active by default (`--project-from-cwd`); if the project is inactive and the tool surface provides `activate_project`, call `activate_project(project=<repo root>, session=<session id>)`. If `Active language servers` is empty, declare the drop and require a new session. Inspect an existing code file with `get_symbols_overview`/`find_symbol`; prefer symbolic tools, use `replace_content` only for file-level editing; tools mode only, no REPL.
3. Scope tool: the `ripwire` bridge — `etki`, `test_sec`, `kapi`, `duzen_kontrol`, `kalite_kapi`, `silme_kontrol`, `oneri`.
4. Text search and reading (Read/Grep/fastsh): last rung.

**Tool order** — never call a second tool for the same question; load deferred tool schemas via tool search before calling; compare candidates internally with docs/measurements and recommend the single best central architecture first:

1. Discovery and orientation: bridge `trail` — `harita`, `ara`, `hepsi`, `sembol`, `cagri` (always pass `dizin` on Antigravity; `cagri` is for call/dependency navigation, change impact belongs to ripwire). The graph refreshes before queries. No index → drop principle; `ripwire` `kod_ara` is fallback-only when Trail is unavailable or unindexed.
2. Change gates (independent of the ladder, never skipped for code changes): ripwire — before changing, `etki` and `test_sec` when needed; before commit/PR `kapi` + `kalite_kapi`; after edits `duzen_kontrol`; before deletion `silme_kontrol`; when unsure `oneri`. `kapi` exit 4 and `kalite_kapi` exit 2 are functional gate signals, not tool failures; in a directory that is not a git repository `kalite_kapi` and file-less `kapi` report `uygulanamaz` (not a deviation, not an error): run `kapi` with the changed files instead. The `ripwire-*` skills describe the flow — map their command examples to the bridge action, do not run raw CLI or unsupported flags.
3. Symbols and edits: Serena — call `initial_instructions` (ladder step 2; use `activate_project` only when inactive and available on the surface), then `find_symbol`, `get_symbols_overview`, `find_referencing_symbols`, `rename_symbol`, symbolic edits; after each symbolic edit call `get_diagnostics_for_file` (note: zero-dep `.mjs` repos lack `@types/node`, so ignore missing-Node-type hints); once a logical unit is done run ripwire `duzen_kontrol`. Deletion: call `silme_kontrol` first, then apply `safe_delete_symbol`. `replace_content` may write CRLF; verify LF (`git diff --check`).
4. Decisions and learnings: bridge `trail` — `oku` at task start/recall (`sorgu` optional; SessionStart also injects ≤2 KB on ZCode/Antigravity), `not` (Decided / Tried and ruled out / Watch out; `touches`, `replaces`) and `kontrol` (`trail check --json`) before commit. Decision evidence is Trail learnings only; Serena memory tools are disabled (`excluded_tools`) and `.serena/memories/` is removed. `--team`/`--just-me` are `trail init` scope flags.
5. Commands: on Windows fastsh — `run`, `run_batch` (`cmds` parallel; dependent steps `jobs` + `after`), `session`; `# allow-shell` only for shell loops, PowerShell cmdlets and long jobs (>30 s). Off Windows use context-mode `ctx_batch`. Browser: `node ~/.agents/agents-tr/tarayici/tarayici.mjs ab ...` for daily work and normal reading (snapshot `@e1`, read, fill/click, console, network, screenshot) and `... cd ...` for deep diagnosis and surgical DOM measurement (`evaluate_script`, heap, performance, source-map; CLI examples in skills map to this wrapper); never call raw `agent-browser`/`chrome-devtools`; `tarayici.mjs ac/durum/kapat` and the dedicated Chrome rules apply. The ZCode `browser-use` plugin is disabled; `browser-use`/`computer-use` skills are not used for browser work; the managed `agents-tr:uyarlama` header on installed browser skills is binding. Always pass `cwd` explicitly (the workspace root) in every fastsh `run`/`run_batch`/`session` call: Antigravity starts stdio MCP servers in its own install directory, not in the workspace, so a call without `cwd` searches the wrong directory.
6. Bulky output: small/medium command slices stay inside fastsh (`max_output_bytes` / spill `slice`/`rg`); route >8–10 KB raw external logs/docs/HTML/reports and post-compaction recovery through context-mode (`ctx_execute`, `ctx_index` + `ctx_search`, `ctx_resume`); confirm numbers, hashes and full lists with commands.
7. Documentation truth: context7, with the version in use. Read only the needed section, summarize and record, and do not re-query the same topic; verify API/parameters before writing code.

OpenCode (no hooks) applies this order manually; Antigravity receives `SessionStart` (`agents-tr-talimat`) readiness + active learnings and `PreToolUse` (`agents-tr-cwd`). Call `get_diagnostics_for_file` after every code edit.

Prefer Read/Grep/ripwire/Trail over Bash for file reading/search; run Windows command-line work through fastsh. At close measure structural tool usage with `node ~/.agents/agents-tr/olcum.mjs --kapanis`; report 0 structural calls as a deviation. Tool failure you cannot fix: offer `agents-tr geri-bildir --konu <title> [files...]` (full copy kept locally, masked; sent only with user consent and at most 64 KB; no token needed).

### ZCode bridge note — Code Mode

The bridge's functions live in the `~/.agents/agents-tr/yerel/araclar.mjs` module (`durum`, `kodAra`, `etki`, `testSec`, `kapi`, `oneri`, `duzenKontrol`, `kaliteKapi`, `silmeKontrol`, `kontrol`, `notYaz`, `oku`, `harita`, `ara`, `hepsi`, `sembol`, `cagri`); call them inside a script and filter the output within the script.

### OpenCode Code Mode note

OpenCode 2.6+ MCP tools are called from `execute` by loading schemas with `search({namespace:"<server>"})` and then `await tools.<server>.<tool>({...})` (hyphenated server: `await tools["yerel-araclar"].ripwire({...})`). Examples: `await tools.fastsh.run_batch({cwd, cmds})`, `await tools["yerel-araclar"].yerel_durum({dizin})`, `await tools["yerel-araclar"].ripwire({eylem:"kod_ara", gorev})`, `await tools["yerel-araclar"].trail({eylem:"harita", dizin})` / `trail({eylem:"oku", dizin})` / `trail({eylem:"not", ...})`, `await tools.context7["resolve-library-id"]` / `tools.context7["query-docs"]`, `await tools.serena.initial_instructions({})` (sufficient when the project is active; `activate_project` only on a project-less surface and only if present in the tool list), for bulky output `await tools["context-mode"].ctx_execute(...)` / `ctx_index` / `ctx_search`. `tools.fastsh.fetch` is not an MCP tool; use `await tools.fastsh.run({cmd:"fetch <url>"})`. A tool name is never guessed; `shell`/`read`/`grep` are only fallbacks when the parent tool is absent; return the `execute` result directly or via `JSON.stringify`.
