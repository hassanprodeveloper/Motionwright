# Build plan: the creator harness (spec 046)

Status: contract phase · PRD: `docs/PRD.md` · Architecture: `docs/HARNESS-ARCHITECTURE.md` · ADRs 0020–0023

## Method: contract first, then parallel build

1. **Contract phase (now).** Kernel schemas and ports are written (below). Each workstream then writes its spec, its domain schemas and IPC contract, **stub modules** (real signatures, bodies call `notImplemented()`), and **red tests** named `*.pending.test.ts(x)`. `pnpm check` stays green (pending tests are skipped); `pnpm test:pending` runs only them and they fail with `NotImplementedError`.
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
| W1 Engine & turns | 047 | `src/main/engine/**` (except port.ts), `src/main/harness/turn/**`, `src/main/harness/prompt/**`, `src/shared/ipc/harness/contract-engine.ts` | `src/main/agent/**`, `src/main/chat/**` (turn, send, service, prompt, stream-blocks), `src/main/claude/**` kept and moved under engine/claude-cli as needed |
| W2 Tool platform | 048 | `src/main/tools/catalog/**`, `src/main/tools/mcp/**`, `src/main/tools/discovery/**`, `src/main/tools/registry.ts`, `src/main/tools/eval/**`, `src/shared/tools/**` (except manifest.ts), `contract-tools.ts` | `src/shared/agent-tools.ts`, `src/main/agent/mcp-server.ts`, `tool-descriptions.ts`, `chat/tool-labels.ts` |
| W3 Jobs | 049 | `src/main/jobs/**`, `contract-jobs.ts`, `src/main/tools/packs/jobs/**`, renderer `components/jobs/**`, `lib/jobs/**` | `src/main/render/queue.ts`, `src/main/still/queue.ts` (process code reused by runners) |
| W4 Sessions & shell | 050 | `src/main/sessions/**`, `src/main/harness/events.ts`, `src/main/boot/**`, `contract-sessions.ts`, `contract-chat.ts`, `contract-app.ts`, renderer `App.tsx`, `components/shell/**`, `components/chat/**`, `lib/sessions/**`, `lib/chat/**`, `lib/nav-view.ts`, preload, `src/main/ipc/**` | `src/main/generations/**`, `src/main/brand-session/**`, `src/shared/generation.ts`, `brand-session.ts`, `blocks.ts`, `chat.ts`, Home/ChatPage/BrandSessionPage components |
| W5 Creative packs | 051 | `src/main/tools/packs/{video,image-design,logo,brand-kit}/**`, `src/main/verify/**`, `contract-brand.ts`, renderer `components/brand/**` | `src/main/build/**`, `still`, `render`, `guard`, `brand`, `knowledge` refactored into packs; `src/shared/brand.ts` rewritten |
| W6 Support packs | 052 | `src/main/tools/packs/{audio,research,studio}/**` | `src/main/voiceover`, `audio`, `research`, `platform`, `presets`, `brief` refactored into packs; `src/shared/design-brief.ts` removed |
| W7 Assets & outputs | 053 | `src/main/outputs/**`, `src/main/elements/**`, `contract-outputs.ts`, `contract-elements.ts`, renderer `components/{gallery,collections,library,storage,activity,mentions}/**` | `src/main/versions`, `gallery`, `collections`, `library`, `storage`, `activity`, `attachments` rewritten on outputs/elements |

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

## Phase 0 and Phase 1 task lists

Filled in after review (one task = one Conventional Commit).
