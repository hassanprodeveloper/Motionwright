# Build plan: the creator harness (spec 046)

Status: complete (2026-12-11). All phases are done and merged; the harness is wired in `src/main/harness/compose/`. · PRD: `docs/PRD.md` · Architecture: `docs/HARNESS-ARCHITECTURE.md` · ADRs 0020–0023

## Method: contract first, then parallel build

1. **Contract phase (done).** Kernel schemas and ports are written (below). Each workstream then writes its spec, its domain schemas and IPC contract, **stub modules** (real signatures, bodies call `notImplemented()`), and **red tests** named `*.pending.test.ts(x)`. `pnpm check` stays green (pending tests are skipped); `pnpm test:pending` runs only them and they fail with `NotImplementedError`.
2. **Review.** An independent reviewer checks the contracts and tests against the PRD and ADRs. Fix until approved.
3. **Phase 0, cutover (one builder, serial).** Wire the harness contract in place of the old one, delete old modules, stub every handler, wipe legacy data at boot. App compiles and starts (most features stubbed).
4. **Phase 1, parallel build (one builder per workstream).** Each builder makes its pending tests pass, renames them to `*.test.ts(x)`, deletes the old code listed for it, keeps `pnpm check` green, commits per task.
5. **Phase 2, integration.** Wire real implementations in `src/main/index.ts`, run scenario evals, verifier pass, Traject log.

## Kernel (owned by the lead; workstreams request changes, never edit)

| File | Contents |
|---|---|
| `src/shared/sessions.ts` | Session, SessionState (bearings), SessionStatus, TabsState, MAX_TABS, DEFAULT_MAX_CONCURRENT_TURNS |
| `src/shared/engine.ts` | EngineId, EngineCapabilities, EngineEvent, EngineErrorCode |
| `src/shared/tools/manifest.ts` | ToolName, PackId, ToolManifest, PackManifest, Requirement, Availability, ToolCard, Tombstone, ToolOutcome, OutputHandle |
| `src/shared/jobs.ts` | Job, JobLane, JobStatus, JobEvent, LaneLimits, MAX_PENDING_JOBS_PER_SESSION |
| `src/shared/outputs.ts` | Output, OutputKind, OutputVersion, VersionId, OutputRef |
| `src/shared/elements.ts` | Element, ElementKind, ElementRef, Mention |
| `src/shared/chat-blocks.ts` | ChatBlock, UserMessage (replace `blocks.ts` at cutover) |
| `src/shared/session-events.ts` | SessionEvent (seq), SessionEventInput, SessionsChanged |
| `src/shared/ipc/harness/contract.ts`, `events.ts` | composition of domain contracts and push events |
| `src/main/engine/port.ts` | Engine, EngineTurnInput, McpEndpoint, ModelImage |
| `src/main/tools/types.ts` | ToolContext, ToolDefinition, PackDefinition, JobSpec, JobRunner, JobRunContext |
| `src/main/harness/ports.ts` | OutputStore, JobQueue, Catalog, EventBus |
| `src/main/harness/not-implemented.ts` | `notImplemented()` for stubs |

## Workstreams and file ownership

A builder edits only files it owns. Shared touch points go through the kernel ports above.

| WS | Spec | Owns (new) | Replaces / deletes (old) |
|---|---|---|---|
| W1 Engine & turns | 047 | `src/main/engine/**` (except port.ts), `src/main/harness/turn/**`, `src/main/harness/prompt/**`, `src/shared/ipc/harness/contract-engine.ts`, `handlers/engine.ts` | `src/main/agent/**`, `src/main/chat/**` (turn, send, service, prompt, stream-blocks), `src/main/claude/**` kept and moved under engine/claude-cli as needed |
| W2 Tool platform | 048 | `src/main/tools/catalog/**`, `src/main/tools/mcp/**`, `src/main/tools/discovery/**`, `src/main/tools/registry.ts`, `src/main/tools/eval/**`, `src/shared/tools/**` (except manifest.ts), `contract-tools.ts`, `handlers/tools.ts` | `src/shared/agent-tools.ts`, `src/main/agent/mcp-server.ts`, `tool-descriptions.ts`, `chat/tool-labels.ts` |
| W3 Jobs | 049 | `src/main/jobs/**`, `contract-jobs.ts`, `handlers/jobs.ts`, `src/main/tools/packs/jobs/**`, renderer `components/jobs/**`, `lib/jobs/**` | `src/main/render/queue.ts`, `src/main/still/queue.ts` (process code reused by runners) |
| W4 Sessions & shell | 050 | `src/main/sessions/**`, `src/main/harness/events.ts`, `src/main/boot/**`, `src/shared/settings.ts` (AppSettings), `contract-sessions.ts`, `contract-chat.ts`, `contract-app.ts`, `handlers/{sessions,chat,app}.ts`, Setup/Settings pages (`EngineSetupCard`, `GeneralSettings`), renderer `App.tsx`, `components/shell/**`, `components/chat/**`, `lib/sessions/**`, `lib/chat/**`, `lib/nav-view.ts`, preload, `src/main/ipc/**` | `src/main/generations/**`, `src/main/brand-session/**`, `src/shared/generation.ts`, `brand-session.ts`, `blocks.ts`, `chat.ts`, Home/ChatPage/BrandSessionPage components |
| W5 Creative packs | 051 | `src/main/tools/packs/{video,image-design,logo,brand-kit}/**`, `src/main/verify/**`, `src/shared/{brand-kit,brand-voice,design-targets,design-targets-still,design-targets-video,verify}.ts`, `contract-brand.ts`, `handlers/brand.ts`, renderer `components/brand/**` | `src/main/build/**`, `still`, `render`, `guard`, `brand`, `knowledge` refactored into packs; `src/shared/brand.ts` rewritten |
| W6 Support packs | 052 | `src/main/tools/packs/{audio,research,studio}/**` | `src/main/voiceover`, `audio`, `research`, `platform`, `presets`, `brief` refactored into packs; `src/shared/design-brief.ts` removed |
| W7 Assets & outputs | 053 | `src/main/outputs/**`, `src/main/elements/**`, `src/main/assets/**`, `src/main/media/**` (harness hosts), `src/shared/assets/**`, `contract-outputs.ts`, `contract-elements.ts`, `handlers/{outputs,elements}.ts`, renderer `components/{gallery,collections,library,storage,activity,mentions}/**`, `lib/{gallery,library,mentions,storage}/**` | `src/main/versions`, `gallery`, `collections`, `library`, `storage`, `activity`, `attachments` rewritten on outputs/elements |

Untouched unless a spec says so: `src/main/modules/**`, `src/main/media/**`, `src/main/voices/**`, `src/main/settings/**`, `src/main/window.ts`, themes.

## Contract-phase rules for workstream writers

- Read `CLAUDE.md`, `docs/PRD.md`, `docs/HARNESS-ARCHITECTURE.md`, ADRs 0020–0023, the kernel files, and your research docs.
- Write: `specs/features/<NNN>-*.md` (template), domain schemas, your `contract-<domain>.ts`, stubs, `*.pending.test.ts(x)`.
- Tests cover every acceptance criterion; name tests after the criterion. Use fakes for engine, clock, fs (tmp dirs), processes.
- Stubs import only kernel and your own files. Do not edit kernel or another workstream's files; write requests under "Kernel change requests" in your spec.
- Gate: `pnpm typecheck && pnpm lint` clean for your files; `pnpm test` green; `pnpm test:pending -- <your paths>` runs and fails only with `NotImplementedError` or assertion failures (no import or syntax errors).
- No commits; the lead commits per workstream.

## Kernel v2 and lead decisions (2026-12-11, after the first contract pass)

Kernel changes (all workstreams adapt; remove local workarounds such as private `defineTool`, `JobsToolContext`, own `ChatTurns`):
- `ToolManifest.label` (required, plain words for the chat). `ToolOutcome` ok gains `detail` (≤ 20 000 chars, e.g. skill + schemas from `tools_load`).
- `tools/types.ts`: `defineTool`/`defineRunner` live here. `ToolContext` gains `dataDir`, `turnId`, `patchBlock`, `elements: ElementResolver`, `jobs: Pick<JobQueue,'get'|'list'|'cancel'>`, `modulePath`. `JobRunContext` gains `dataDir`, `elements`, `modulePath`. `ctx.enqueue` posts the `job` chat block and adds waited jobs to `state.waitingOn` (implemented by W2's tool context, not by packs).
- `harness/ports.ts`: `OutputStore.create` takes the first `files` (an output always has ≥ 1 version). New ports `ElementResolver`, `Trash` (W7), `ChatLog` (W4). `JobQueue` gains `retry`, `shutdown`. `TurnRunner` gains `cancelQueued`, `retry`, `idle`. `ToolServer.openTurn(sessionId, turnId, signal)`. `Catalog.find` takes an optional `pack` filter.
- `jobs.ts`: `JobSummary` (no payload) and `JobEvent` carries it; `Job.retryOf`. `outputs.ts`: `OutputVersion.source`. `elements.ts`: `Element.seconds`. `session-events.ts`: patch `transient` (not saved).
- `ipc/harness/events.ts` spreads `engineEvents`, `outputsEvents`, `elementsEvents`.
- `pnpm test:pending <paths>` (no `--`) filters by path.

Ownership additions: W4 owns `src/shared/settings.ts` (adds `turns.maxConcurrent` 1..8, default 3, and the research switch). W7 owns `src/shared/attachments.ts`, `src/main/media/**` and writes the ADR 0016 amendment for `output`, `element`, `attachment` media hosts. W7 writes `src/main/ipc/harness/handlers/{outputs,elements}.ts`; W5 writes `.../handlers/brand.ts`; W3 `.../handlers/jobs.ts`; W1 `.../handlers/engine.ts`; W2 `.../handlers/tools.ts`; W4 owns `register.ts` and composes them.

Decisions on open questions:
- Tool prefix = pack id up to its first hyphen (`image-design` → `image_`, `brand-kit` → `brand_`); prefixes must be unique. Tool names are the ones in W2's `eval/expected-tools.ts`, plus `logo_verify` and `audio_use_recording`.
- Core tools (≤ 10): `tools_find`, `tools_load`, `tools_run`, `jobs_status`, `studio_ask_questions`, `studio_show_plan`, `studio_update_brief`, `studio_note`, `studio_update_plan` (9). No other pack adds core tools.
- `tools_load` on an already loaded pack returns its skill again (recovery after compaction). Claude's own ToolSearch is not used.
- Session status: `working` while a turn runs **or** a waited-on job is pending; `done` otherwise after a turn; failed turns set `failed` + unread. Auto-resume runs even when the tab is closed. Sidebar sorts by `updatedAt` (last activity). Deleting a running session cancels its turn and jobs, then moves it to the trash. No OS notifications or Dock badge in v1 (unread markers only).
- `chat:send` returns when the message is accepted, never when the turn ends. The user message is written to the chat when delivered to the engine.
- Fixed system prompt: written to `<sessionDir>/system-prompt.md` on the first turn and reused byte for byte.
- Jobs: retry makes a new id with `retryOf`; cancelled jobs cannot be retried; a runner that ignores abort loses its lane slot after a 10 s grace; finished job files older than 30 days are pruned at boot; the user retrying from the sheet resumes the session if the original was waited on.
- Elements are passed to tools as `ElementRef` inputs, resolved with `ctx.elements`. Mentioned images go to tools as references, not as model images. Voice-pack samples appear as `voice` elements (`source: 'pack'`).
- Brand kits are stored in `<data>/kits/<id>.json` (outside the legacy wipe) and each change adds a version to a `brand-kit` output; rolling back that output restores the kit file to that version. Verify budget lives in `<session>/verify/budget.json`, reset by W1 on each user message.
- Audio: `audio_use_recording` handles user recordings without Kokoro; without Whisper, captions fall back to sentence timing with a warning. Captions are a file inside the video/audio output version, not a new kind. The YouTube platform guide becomes studio skill text. Destination sizes are app defaults marked unverified until checked against official pages.
- Collections group outputs only (no brand kit or destination). Storage keeps empty-trash and export; "clear history" and "clear caches" are dropped. Old style packs (`knowledge`) are dropped unless a pack skill uses them. `hyperframes lint` stays as a video verify check. Custom canvas sizes: allowed with explicit width/height on image targets. JPEG export: Chrome writes PNG, ffmpeg converts to JPEG. Pack voice elements take file size from the sample file and length from the voice-pack catalogue.

## Review round 1: lead decisions (2026-12-11, fixes for docs/reviews/contract-review.md)

Seam ownership (one owner each):
- **Session status and unread: W1 only.** W1 sets `status`/`unread` on every turn and job transition. W4 drops `report`/`nextStatus`; W4 keeps `markRead` (renderer clears unread when the session is viewed) and the boot reset. Rule: main always sets `unread` when a session reaches done/failed/needs-you; a job nobody waited on sets unread and keeps `working` if another waited job is pending, else `needs-you`. Boot reset: `working` → `idle` unless a waited-on job is still queued.
- **Job tracking: W2 exports `trackJob(sessionId, job)`** (posts the `job` chat block; adds the id to `waitingOn` when `waitedOn`). `ctx.enqueue` and W3's `jobs:retry` handler (injected hook) both use it, so a sheet retry of a waited job resumes the session.
- **Auto-resume (W1)** subscribes to `queue.onChange` only after `queue.recover()`; jobs interrupted by a restart set the session `needs-you` + unread (no resume at boot). On quit, auto-resume stops before `queue.shutdown()`.
- **`queue.onChange → EventBus.jobChanged`**: W4 wires it in Phase 2.
- **Retry rules (W3):** refused for a deleted session and for a job that already has a retry (`retryOf`); the sheet hides Retry in both cases.
- **Session delete (W4):** clear `state.waitingOn`, cancel turn and jobs, `turns.idle`, then `Trash.put(kind 'session')`. **Session restore (W7):** `Trash.onRestore('session', …)` pushes `sessionsChanged`.
- **`chat:open`** returns `max(saved lastSeq, bus.currentSeq(id))` (W4) so live-only events never cause reload loops.
- **`session.json` writes** are serialised per session inside `SessionStore.update` (W4); every workstream writes only through it.
- **Settings:** `AppSettingsService.current()` is a sync snapshot kept fresh on change (W4); W1 reads the turn limit from it.
- **Tool rollback:** tools get `Omit<OutputStore, 'rollback'>`; rollback only happens through W7's `OutputService` (marks chat blocks, restores kits).
- **Brand kits (W5):** export `restoreKit(dataDir, outputs) => (output: Output) => Promise<void>` (reads the current version's `kit.json`, writes `<data>/kits/<id>.json`, sets kit `version = max + 1`). `brand_update` from a session without the kit's output creates a `brand-kit` output there. Kit voice = `{ kind: 'preset', id, speed? } | { kind: 'element', ref: ElementRef }`.
- **Destinations: one registry, W5's `src/shared/design-targets.ts`** (ids, canvas, safe area, keep-outs, duration limits, `verified` flag). W5 adds the targets W6 had (tiktok-video, instagram-reel, youtube-shorts, instagram-carousel, linkedin-document, ad-square, …). W6 deletes `src/shared/studio-destinations*.ts` and keeps only platform rules (metadata, notes, sources) inside its pack folder, keyed by `DesignTargetId`.
- **JPEG:** Chrome writes PNG, ffmpeg converts (W5); `image_export` requires `browser` and `ffmpeg`.
- **Thumbnails for video outputs: W7** (ffmpeg frame grab), not W5.
- **Pack voice length:** computed from the WAV header of the sample (W7, no ffprobe).
- **Captions:** W6 writes `captions.json` into the audio output version; W5's `video_write` takes an audio output handle and copies captions into the video version. Caption warning shows when `precision !== 'word'`; `precision: 'none'` returns an error with a fix.
- **Pages without an owner:** Setup and Settings pages → W4; Voices UI → W7 (part of Library).
- **Ownership additions:** W7 owns `src/main/assets/**`, `src/shared/assets/**`, renderer `lib/{gallery,library,mentions,storage}/**`. W6 owns nothing in `src/shared/` after the destinations move.
- **Deletions:** no Phase 1 task deletes old code outside its own new folders. **All old code is deleted in Phase 0** (below). Phase 1 builders port old behaviour from `git show main:<path>`.

## Chat context continuity (2026-12-11, user requirement)

The agent keeps the whole chat context of a session. Owner: W1 (spec 047).

- The engine holds the context: every turn of a session (send, inbox message, retry, answers, plan decision, auto-resume) continues the saved `engineSessionId` (`--resume`).
- The harness picks the id of a new engine session and saves it before the first turn runs (`EngineTurnInput.newEngineSessionId`, `--session-id`), so a cancelled or failed first turn still leaves a session to continue.
- When the engine cannot continue (session lost, or an engine without resume), the turn gets the chat transcript instead: newest turns whole, up to `TRANSCRIPT_MAX` = 64000 chars, thinking excluded. A future engine switch uses the same path.
- One running turn per session, so two tabs never fork the engine session. Bearings (brief, plan, notes, brand kit) are re-sent every turn on top.

## Review round 2: lead decisions (2026-12-11)

- **Read-modify-write of session state:** kernel `ToolContext.updateState(patch: StatePatch)` accepts a function `(state) => Partial<state>` that runs inside the session's write lock on the fresh state. W4 `SessionStore.update` accepts `patch | (session => patch)`, and W4 exports `updateState(sessionId, StatePatch)` + `loadSession` for W2's `createContextFactory`. Every add/remove on `waitingOn`, `notes`, `plan`, `loadedTools` uses the function form (W1 auto-resume, W2 trackJob and `tools_load`, W5 brand, W6 studio). Test: a parallel add and remove on `waitingOn` both survive. Research per-turn counters use a per-session mutex inside the pack.
- **Voice pack skip flag:** `AppSettings.voicePackSkipped: boolean` (default false), set through `settings:update`; no voices-domain channel. Owner W4.
- **Boot order:** `wipeLegacyData()` → `queue.recover()` → `bootHarness()` (reset statuses, prune) → `startAutoResume()`. Auto-resume and every session writer treat a missing (deleted) session as a no-op.
- **Phase 0 registration:** Phase 0 builds `registerHarnessIpc` + a not-built filler; W4 P1-13 owns `composeHandlers`. Tests split so Phase 0 can rename its own.
- **`jobs:retry` hook:** `afterRetry(job)`; Phase 2 adapter `(j) => trackJob(j.sessionId, j)`; a throwing hook is logged and the retry still returns the new job.
- **Destinations:** W6 platform rules hold only platform text; sizes and bytes come from `targetOf` (W5). W6 imports `BrandVoice` from `@shared/brand-voice`; a `pack-<id>` element voice maps to preset `<id>`.
- **Brand kits:** pack-level `requires: []` (modules on tools); `brand:delete` moves the kit to W7's Trash (kind `brand-kit`), restored via `onRestore('brand-kit')` in Phase 2; W5 exports `brandVoice(dataDir)` for W6; W1's dependency is named `resetVerifyBudgets`.
- **Outputs:** kernel `Output.lastVersion` (highest number ever given); versions are never renumbered, even after the trash is emptied.
- **Mention counts:** W4 provides `mentionCounts(): Promise<Map<elementId, number>>` (one count per sent message that mentions it), replacing `mentionedIds`; W7 usage reads it.
- **Kept Voice components** stay where Phase 0 keeps them; W7 imports them; only new wrappers go in `components/library/voices/`.
- **Sub-agent hooks (future feature, no behaviour now):** kernel `Session.profile` (default `main`) and optional `Session.parentSessionId`. W1's `buildSystemPrompt(packLines, profile = 'main')` takes the profile; only `main` exists now. W4 lists only sessions without a parent in the sidebar. A later spec adds an `agents` pack (spawn/status/send/stop as jobs, results via `<background-result>`), profiles, depth limits and nested UI.
- **Duplicate channels:** Phase 0 dropped `settings:get` and `app:getInfo` from the old core contract (since removed); the harness `contract-app.ts` owns them.

## Phase 0: cutover (one builder, serial, before Phase 1)

Goal: the repo contains only the harness contracts, stubs, kept modules and pending tests; `pnpm check` is green; `pnpm dev` starts to an app shell (features may show "not built yet").
The Phase 0 builder may edit kernel files and any old file.

1. **Keep** (old code still used): `src/main/{modules,voices,settings,claude,machine,diagnostics,media}/**`, `src/main/window.ts`, `src/main/env.d.ts`, `src/main/csp.test.ts`, `src/main/audio/sidecar/**`, `src/shared/{blocks-stream,attachments,stamp,settings,research,questions,claude,claude-install,modules,voice-samples,voice-samples-data,canvas}.ts`, themes, and renderer files for Setup/readiness/modules/settings/voices (`SetupPage`, `ReadinessScreen`, `ModuleRow`, `Voice*`, `components/settings/**`, `lib/{modules,readiness,settings,voices,voice-pack,voice-player,usage}-view.ts`, `use-{modules,claude-status,claude-usage,voices,voice-pack,voice-playback,now,load}.ts`, `nav-view.ts`). Plus anything these import (follow typecheck).
2. **Delete** every other file that exists on `main` under `src/` (old agent, chat, generations, brand-session, brand, build, still, render, guard, knowledge, voiceover, audio (except sidecar), research, platform, presets, brief, versions, gallery, collections, library, storage, activity, attachments, ipc handlers, old shared schemas, old renderer components/lib and their tests). Exception: if a new (non-old) file imports an old file, `git mv` it into the importing workstream's folder instead.
3. **Contract:** `src/shared/ipc/contract.ts` = `harnessContract` + kept domains (modules, voices, diagnostics, core/app info only if not duplicated); runtime check in a test that no channel name appears twice. `harnessEvents` + kept events. Delete `contract-{storage,activity,media,attachments,collections,brief,brandsession,voiceover}.ts`.
4. **Main:** `src/main/index.ts` boots kept services and registers every harness channel through W4's `registerHarnessIpc` plus a "not built yet" filler for every channel without a handler (typed error). `composeHandlers` itself is W4 P1-13. Legacy wipe (`wipeLegacyData`) runs at boot. Kept `use-voice-pack.ts` moves to `settings:get`/`settings:update` with `AppSettings.voicePackSkipped`; `use-research.ts` and `use-platform.ts` are deleted (their channels are gone).
5. **Preload/renderer:** preload exposes the new contract; `App.tsx` renders static placeholders where W4's shell view-models are still stubs (stubs throw while rendering); Setup still works.
6. **Docs:** update `CLAUDE.md` "Folder map" and "IPC convention" to the harness layout: channels in `src/shared/ipc/harness/contract-<domain>.ts`, handlers in `src/main/ipc/harness/handlers/<domain>.ts`, composed by `composeHandlers`.
7. One commit per step above (6 commits), `pnpm check` green after each.

## Phase 1 and Phase 2 task lists

The task lists live in each spec ("Tasks" section): one task = one Conventional Commit, each naming the pending test files it turns green. This section sets the order rules across workstreams.

### Phase 1 (parallel, one builder per workstream, after Phase 0 is merged on the branch)

| WS | Spec | Tasks | Notes |
|---|---|---|---|
| W1 | 047 | 13 | Task with tool labels goes after W2 builds `src/shared/tools/labels.ts`; until then its 2 adapter tests stay red (allowed). |
| W2 | 048 | 13 | Build `labels.ts` early (W1 waits on it). Search eval gate is switched on in Phase 2. |
| W3 | 049 | 15 (+2 Phase 2) | Done, merged. Tasks 16–17 (Phase 2 wiring) are done in compose. |
| W4 | 050 | P1-1..P1-20 | P1-13 `composeHandlers` replaces Phase 0's filler. |
| W5 | 051 | 16 | |
| W6 | 052 | 18 | |
| W7 | 053 | P1-1..P1-28 | |

Rules for every builder:
1. Work on `feat/agentic-harness` in its own git worktree branch `build/w<N>`; edit only the files the ownership table gives it (kernel files: ask the lead).
2. Per task: make the named `*.pending.test.ts` tests pass, rename them to `*.test.ts`, run `pnpm check`, commit (Conventional Commit, explicit paths). Port old code with `git show main:<path>`; never import deleted code.
3. A test that needs another workstream's real code stays pending and is listed in the final report.
4. Shared seams in `docs/reviews/contract-review.md` "Build order constraints" stay stable; a change goes to the lead first.
5. Done = all own pending tests renamed (except rule 3), `pnpm check` green, branch rebased on `feat/agentic-harness`.

The lead merges the seven branches one at a time (`pnpm check` after each).

### Phase 2 (one builder, serial)

1. Wire real implementations in `src/main/index.ts` per each spec's "Cross-workstream wiring" / Phase 2 tasks: boot order `wipeLegacyData → queue.recover → bootHarness → startAutoResume`, quit `stop → queue.shutdown`; `queue.onChange → bus.jobChanged`; `afterRetry: (j) => trackJob(j.sessionId, j)`; `createSessionAccess(store)` into W2; W5 `restoreKit`/`brandSummary`/`brandVoice`/`resetVerifyBudgets`; W7 `createTurnInputResolver`, `mentionCounts`, `onRestore('session' | 'brand-kit')`.
2. Turn on the remaining cross-workstream pending tests; switch on the search eval gate (≥ 90% top-5).
3. Scenario evals with the fake engine (video, image, logo, brand kit, research, auto-resume, delete/restore, chat context after cancel and after lost session).
4. `mw-verifier` over specs 046–053; fix, then mark specs done; log the slice to Traject.

## Follow-up slices (2026-12-11)

Built after the harness, same method (lead adds kernel types first in `2ffa38c`, then parallel builders in worktrees, lead merges, independent verifiers + security review):
- **054 long-form work and recovery:** voiceover in gapless parts with checkpoints (Kokoro edge silence trimmed so pauses match the plan exactly), video segments + `video_join`, resumable jobs re-queued at boot, recovery turn after a cut-off, waits for offline / usage limit / back-off, pause, continue and stop.
- **055 user memory:** local Markdown memory store, `<memory>` bearings section, core tools `memory_save` / `memory_forget` / `memory_read` (core set now 12), Memory page, on / read-only / off and per-chat off; saves refused in turns that read outside content; the Claude CLI's own auto memory is off.
- **056 agent app control:** `app_*` tools over the same IPC handlers as the UI, safe / confirm / never tiers, one-time confirm tokens redeemable only from the user's click, coverage test over every channel.

Then `main` (which had moved on with features built on the old app) was merged with `-s ours` so PR #8 is mergeable, and main's newer features were ported onto the harness:
- **057 brand palette and fonts:** palette code (culori, material-color-utilities, rampensau, poline) in `src/main/brand/palette`, tools `brand_suggest_palette` / `brand_tint_scale` / `brand_suggest_fonts` / `brand_use_font` / `brand_draft`, palette and font option cards, licence-gated Fontsource downloads on pick, brand kit drafts with autosave, Brand kits page.
- **058 own voices and cloned voiceover:** own voice samples (import or record, rights confirm, mic permission per ADR 0026), Chatterbox voice engine module replacing Kokoro presets (ADR 0027), checkpoints keyed by voice reference and engine version.
- **059 chat template parity:** user message row with Sent / Delivered, centred notices, artifact card, preview header, composer top actions with the research switch.
- **060 voice dictation:** port of Orca's speech module: on-device transcribe-cpp in a utility process (ADR 0028), Parakeet/Whisper models as modules, cloud transcription, AI cleanup, Settings > Voice, composer mic.

