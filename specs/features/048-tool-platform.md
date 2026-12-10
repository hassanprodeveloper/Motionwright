---
id: 048
title: Tool platform — registry, catalog, discovery, MCP server, search eval
status: draft # contract phase (docs/BUILD-PLAN.md)
---

## Goal

The agent starts every session with a few core tools and finds, loads and runs any other tool on demand, on any engine, through one harness-owned catalog and MCP server (PRD R3, ADR 0021).

## User stories

- As a creator, I want the agent to find the right tool for "make me a thumbnail" without me picking a flow, so that I just say what I want.
- As a creator, I want a tool that cannot run (missing ffmpeg, research off) to tell me exactly what to install or turn on.
- As a maintainer, I want to add a tool by adding it to a pack folder with a manifest and eval phrasings, so that nothing else changes.

## Prior art

Reuse-first (ADR 0018), from `docs/research/tool-context-management.md`:

| Source                                       | Licence | Choice                                                                                                                            |
| -------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| MiniSearch (lucaong/minisearch)              | MIT     | **Use** for the catalog index. Not installed yet: Phase 1 adds `minisearch` (lead approves the dep).                              |
| @modelcontextprotocol/sdk 1.32.2 (installed) | MIT     | **Use** the low-level `Server` + `StreamableHTTPServerTransport`, stateless JSON, as the old `src/main/agent/mcp-server.ts` does. |
| Docker MCP Gateway `mcp-find`/`mcp-add`      | MIT     | Idea for `tools_find`/`tools_load`.                                                                                               |
| MCP-Zero (two-level routing)                 | MIT     | Idea: `pack` filter on `tools_find`.                                                                                              |
| Toolshed / RAG-MCP                           | papers  | Idea: index example phrasings; Recall@5 eval.                                                                                     |
| zod 4 `z.toJSONSchema` (installed)           | MIT     | Input JSON Schema for `tools/list` and `tools_load`.                                                                              |

## Acceptance criteria

Registry (`src/main/tools/registry.ts`)

- [ ] AC-1 `createRegistry(packs, { tombstones })` indexes packs: tools by name (sorted), packs by id, all runners.
- [ ] AC-2 Rejects duplicate tool names and duplicate pack ids.
- [ ] AC-3 A tool's `manifest.pack` equals its pack id and its name starts with `toolPrefix(packId)` = the **first hyphen word of the id** + `_` (`image-design` → `image_`, `brand-kit` → `brand_`); no two packs share a prefix.
- [ ] AC-4 At most `MAX_CORE_TOOLS` (10) core tools in total; the 3 discovery tools count.
- [ ] AC-5 Rejects a manifest that fails Zod, a non-object input schema, a name longer than `MAX_TOOL_NAME_LENGTH` (64 − `mcp__motionwright__`), and a skill that is empty or longer than `SKILL_MAX`.
- [ ] AC-6 An `async` tool's pack has at least one runner; runner kinds are unique across packs.
- [ ] AC-7 Tombstones are unique, never share a live name, and `replacedBy` (tombstone or deprecated) names a live, non-deprecated tool; core tools are never deprecated.
- [ ] AC-8 All problems are reported at once in `RegistryError.problems`.
- [ ] AC-9 `loadDefaultPacks()` returns the packs of `DEFAULT_PACK_IDS` in order and they validate.

Catalog (`src/main/tools/catalog/`)

- [ ] AC-10 `createCatalog` satisfies the kernel `Catalog`; `manifests()`/`core()` sorted by name; `get(name)`.
- [ ] AC-11 `find` ranks by name words, keywords, summary, examples; default 5, max 8 cards; never core, discovery or tombstoned tools; deprecated after all others; `loaded` flags; optional `pack` filter; no match → `[]`.
- [ ] AC-12 Unavailable tools are returned with `availability: missing` and the fix, not hidden.
- [ ] AC-13 `availability(name)` = pack + tool requirements, each unmet one listed once, fixes joined; unknown name throws.
- [ ] AC-14 `tombstone(name)` answers for removed names only.
- [ ] AC-15 `packLines()`: one `"<id>: <summary>"` line per pack except `tools`, sorted by id, byte-stable and independent of availability (cache-safe system prompt).
- [ ] AC-16 `skillFor(pack)` returns the skill or undefined.
- [ ] AC-17 `createRequirementChecker(probes)`: module/setting/credential through injected probes; fix text `Install <id> in Settings → Modules.` / `Turn on <id> in Settings.` / `Add your <id> key in Settings.`; a throwing probe counts as unmet. Setting ids map to W4 settings keys: `research` → `research.enabled` (the `setting` probe is wired by W4).
- [ ] AC-18 `listPackStatus` answers `tools:list`: packs sorted by id, tools by name, per-tool availability and `deprecated`; a pack is `ready` only when all its tools are.

Discovery pack `tools` (`src/main/tools/discovery/`)

- [ ] AC-19 `tools_find`, `tools_load`, `tools_run` are core tools of pack `tools`; `tools_find` returns cards as JSON (`loaded` from the session), honours `pack`/`limit`, and on no hit says to try other words.
- [ ] AC-20 `tools_load` appends new names to `session.state.loadedTools` in one function-form `updateState(state => …)` computed from the fresh state (order kept, no duplicates); two parallel loads in one turn keep both packs' tools; core and already-loaded names are no-ops.
- [ ] AC-21 `tools_load` puts in `detail` (≤ `DETAIL_MAX`) the skill of every pack named in the call — also when already loaded (recovery after compaction) — and each accepted tool's input JSON Schema; `summary` says tools are listed from the next turn and to use `tools_run` now.
- [ ] AC-22 `tools_load` refuses unknown (fix: `tools_find`), tombstoned (replacement) and unavailable (fix) names while loading the rest; `error` only when nothing loaded.
- [ ] AC-23 `tools_load` refuses past `MAX_LOADED_TOOLS` (25).
- [ ] AC-24 `tools_run` runs a core or loaded tool through `dispatch`, unchanged outcome; refuses unloaded tools (fix: `tools_load`), discovery tools, tombstones (replacement); invalid input lists the fields.

Dispatch (`src/main/tools/mcp/dispatch.ts`, shared by MCP and `tools_run`)

- [ ] AC-25 Tombstoned, unknown and unavailable tools and invalid input are refused with a `fix`; the tool never runs.
- [ ] AC-26 Never throws: a throw → `error` with message only; an abort → `error: "Cancelled."`; an invalid outcome → `error` "invalid result"; over-long `summary`/`error`/`fix` cut to the limit ending in `TRUNCATED_MARK`.

MCP server (`src/main/tools/mcp/`, kernel `ToolServer`)

- [ ] AC-27 `openTurn(sessionId, turnId, signal)` returns `serverName: motionwright`, a `127.0.0.1` URL per turn, a fresh 48-hex token, and `allowedTools` = core + discovery + live loaded tools, sorted (unknown/tombstoned loaded names dropped).
- [ ] AC-28 Missing or wrong token → 401; unknown, closed or aborted turn → 404; other turns unaffected.
- [ ] AC-29 `tools/list` returns exactly `allowedTools`, JSON Schema inputs, deprecated descriptions start "Deprecated, use X."; the listing is fixed for the turn.
- [ ] AC-30 `tools/call` returns the outcome as JSON text; `isError` only for `error`, which carries `fix`; discovery find → load → run works in one turn.
- [ ] AC-31 An `ok` preview is attached as PNG image content only when inside the session folder, `.png`, ≤ `MAX_PREVIEW_BYTES`; the text omits the path.
- [ ] AC-32 A tool not listed this turn → error with fix "call it with tools_run"; unknown/tombstoned explain.
- [ ] AC-33 Aborting the turn aborts in-flight calls' signals and drops the turn; `close()` resolves.

Labels, composition, eval, IPC

- [ ] AC-34 `toolLabel`/`toolDetail` (`src/shared/tools/labels.ts`): strip MCP prefix; pack labels, discovery labels, `tools_run` labelled as its inner tool, else plain words; detail = query / url / file count / loaded names, ≤ 160 chars, never content.
- [ ] AC-35 `createToolPlatform` puts the discovery pack first, builds registry → catalog → server; a pack clashing with `tools` fails with `RegistryError`.
- [ ] AC-36 Eval fixture: ≥ 100 unique creator requests covering video, thumbnails, posters, ads, logos, brand kits, voiceover, music, captions, research, presets, platform metadata; every expected non-core tool used; real packs ship them (and the expected core tools as core). The core set of the real packs is exactly the 3 discovery tools + `EXPECTED_CORE_TOOLS` (9). Data-only checks live in `eval/cases.test.ts` (green now); checks against the real packs stay pending.
- [ ] AC-37 `runSearchEval` reports total/hits/recall/misses; on the real packs top-5 recall ≥ 0.9 (runs in `pnpm check` once renamed).
- [ ] AC-38 IPC `tools:list` (`{}` → `PackStatus[]`, tools carry `label`), handler in `src/main/ipc/harness/handlers/tools.ts`.
- [ ] AC-39 `createContextFactory` builds the kernel `ToolContext` per call: fresh session, `sessionDir`, `dataDir`, `turnId`, signal; `emit` → `ChatLog.add`, `patchBlock` → `ChatLog.patch`, `updateState` saves and refreshes `ctx.session`; `modulePath`, `elements`, `jobs`, `outputs` passed through. `loadSession` is W4's `SessionAccess.loadSession` (`Session | undefined`); an unknown (deleted) session rejects with `SessionGoneError`, and the server answers that call (or `openTurn`) with `error: "This session no longer exists."`.
- [ ] AC-40 `ctx.enqueue` forces the session id, queues, then calls `trackJob`; `ctx.outputs` is `Omit<OutputStore, 'rollback'>`.
- [ ] AC-41 `createJobTracker(...)` exports `trackJob(sessionId, job)`: posts a `job` chat block `{ jobId, lane, label }` and, when `job.waitedOn`, adds the id to `state.waitingOn` once, with the function form of `updateState` (parallel tracks keep both ids). W3's `jobs:retry` handler gets it as its `afterRetry` hook. A deleted session makes it a no-op (no block, no state write, no throw).

## Design

- **UI:** none in this spec. `tools:list` feeds a "Tools" section in Settings/Setup (W4 renders it: pack, ready or "Install X").
- **Logic:**
  - `registry.ts` — pure validation + index over an injected pack list; `loadDefaultPacks()` is the only place that imports `./packs/<id>` (Phase 1).
  - `catalog/` — `index.ts` MiniSearch index (fields name words ×3, keywords ×2, summary ×1.5, examples ×1; prefix + fuzzy 0.2), `requirements.ts`, `pack-status.ts`, `tombstones.ts` (empty: legacy data is wiped, R9).
  - `discovery/` — pack factory with a deps getter (the registry contains the pack; the catalog is built from the registry).
  - `mcp/` — `dispatch.ts` (one call → valid `ToolOutcome`), `result.ts` (outcome → MCP content), `server.ts` (HTTP, auth, per-turn listing), `tool-context.ts` (kernel `ToolContext`), `track-job.ts` (`trackJob`: job block + `waitingOn`, shared with W3's retry), `platform.ts` (composition root).
  - `eval/` — golden cases per pack (`cases-*.ts`), `expected-tools.ts`, `run-eval.ts`.
  - `src/shared/tools/platform.ts` constants (`toolPrefix`, `MCP_SERVER_NAME`, limits), `labels.ts`, `pack-status.ts`.
- **Decisions:** prefix = first word of pack id (matches packs already written: `brand_*`, and short names); discovery tools are `core` and count toward 10 (9 used); `packLines` ignores availability so the system prompt never changes mid-session; `tools_load` returns the skill of every pack named, every time (lead decision; recovers after compaction); `tools_run` requires a prior `tools_load` so the skill is always delivered first; JSON text (not prose) in MCP results so every engine parses the same shape.
- **IPC:** `tools:list` in `src/shared/ipc/harness/contract-tools.ts`, handler `src/main/ipc/harness/handlers/tools.ts` (W4's `register.ts` composes it). The agent never uses IPC for tools.
- **Data:** none persisted by W2; `session.state.loadedTools` (kernel) is written through `ToolContext.updateState`.

## Files

New (stubs now): `src/main/tools/registry.ts`, `catalog/{index,requirements,pack-status,tombstones,fakes,catalog-fixture}.ts`, `discovery/{index,manifests,schemas,find,load,run,fixture}.ts`, `mcp/{dispatch,result,server,tool-context,track-job,platform,server-fixture}.ts`, `src/main/ipc/harness/handlers/tools.ts`, `eval/{cases,cases-video,cases-image,cases-brand,cases-audio,cases-support,expected-tools,run-eval}.ts`, `src/shared/tools/{platform,labels,pack-status}.ts`, `src/shared/ipc/harness/contract-tools.ts`. Tests: 20 `*.pending.test.ts` files (81 pending tests; the IPC contract test is now a regular test).

Old code (`src/shared/agent-tools.ts`, `src/main/agent/mcp-server.ts`, `tool-descriptions.ts`, `src/main/chat/tool-labels.ts`) is deleted in Phase 0, not here; Phase 1 ports ideas from `git show main:<path>`.

## Out of scope

Embedding search; `list_changed` notifications; Claude-native `ToolSearch`/`alwaysLoad` mode (W1 may add `_meta` later); unloading tools; approvals by `risk`; paid/automation packs.

## Tasks (Phase 1, one commit each, `pnpm check` green)

1. chore(deps): add `minisearch` (MIT).
2. feat(tools): shared platform constants and labels (AC-34), ported from `git show main:src/main/chat/tool-labels.ts`.
3. feat(tools): registry validation and index (AC-1..8).
4. feat(tools): requirement checker and availability (AC-17, AC-13).
5. feat(tools): catalog search, tombstones, pack lines, skills (AC-10..16).
6. feat(tools): pack status + `tools:list` contract (AC-18, AC-38).
7. feat(tools): dispatch (AC-25, AC-26).
8. feat(tools): discovery pack find/load/run (AC-19..24).
9. feat(tools): outcome → MCP result (AC-30, AC-31).
10. feat(tools): MCP tool server with per-turn auth and listing (AC-27..33), ported from `git show main:src/main/agent/mcp-server.ts`.
11. feat(tools): `trackJob` and the tool context (AC-39..41); platform composition root (AC-35); `tools:list` handler.
12. feat(tools): default pack list (AC-9) once all packs exist.
13. test(tools): search eval fixture and ≥ 90 % gate (AC-36, AC-37), tune pack summaries/keywords with pack owners.

## Kernel change requests

All resolved in Kernel v2 (docs/BUILD-PLAN.md): `Catalog.find` `pack` filter; `ToolOutcome` ok `detail` (≤ 20 000); required `ToolManifest.label`; `defineTool`/`defineRunner` in `tools/types.ts` (discovery uses them, no casts); no pack prefix override (prefix = first word of the pack id, unique). None open.

## Cross-workstream requests

- **All pack owners (W3, W5, W6):** names `<first word of pack id>_<verb>`, exactly as in `eval/expected-tools.ts` (lead-fixed): video `video_write, video_render_draft, video_render_final, video_verify`; image-design `image_write, image_export, image_verify`; logo `logo_create, logo_refine, logo_export, logo_verify`; brand-kit `brand_create, brand_update, brand_get, brand_list, brand_apply`; audio `audio_voiceover, audio_use_recording, audio_music, audio_captions, audio_list_voices`; research `research_search_web, research_fetch_page`; studio `studio_check_platform_metadata, studio_destination_presets`; jobs `jobs_cancel`. Core set fixed at 9: `tools_find, tools_load, tools_run, jobs_status, studio_ask_questions, studio_show_plan, studio_update_brief, studio_note, studio_update_plan`. Keyword-first summaries, ≥ 2 real phrasings in `examples`, a plain `label`.
- **W5:** "brand from website/logo" requests map to `brand_create`; if you add `brand_from_site`/`brand_from_logo`, tell W2 to retarget cases.
- **W1:** use `createToolPlatform().server` as `ToolServer`; build `ToolCallBlock.label/detail` with `toolLabel`/`toolDetail`; system prompt pack list from `catalog.packLines()`.
- **W4:** compose `toolsHandlers` in `register.ts`; export `updateState(sessionId, StatePatch)` (runs under the session write lock; function patches see fresh state) and `loadSession(sessionId)`, plus `ChatLog`, for `createContextFactory` and `createJobTracker`; settings/modules probes for `createRequirementChecker`.
- **Phase 2 wiring:** `trackJob = createJobTracker({ loadSession, updateState, chat })` (W4's functions); `contextFor = createContextFactory({ …, trackJob deps })`; W3's `jobs:retry` hook `afterRetry: (j) => trackJob(j.sessionId, j)` (a throwing hook is logged, the retry still returns).
- **W3:** `JobQueue.enqueue` rejects with a plain message past the per-session pending cap; the tool context posts the `job` block and `waitingOn`, packs must not.

## Open questions

None open. Resolved: skill re-delivery (every `tools_load`); Claude ToolSearch/`alwaysLoad` not used; elements reach tools as `ElementRef` inputs resolved with `ctx.elements`.
