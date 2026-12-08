# Motionwright: Architecture

Status: draft for review · Applies to: v1

This page shows how the pieces fit. It does not repeat decisions: each rule links to the ADR that made it, and the ADRs win if the two disagree. Terms are in [GLOSSARY.md](GLOSSARY.md), scope is in [vision.md](vision.md), and the build order is in [roadmap.md](roadmap.md).

Three labels are used throughout:

- **Built**: exists in the repo today (slice 1 work).
- **Planned**: decided in an ADR or the roadmap, not built yet.
- **Proposed**: a design choice made on this page that no ADR has recorded yet. Each one is listed in [Open decisions](#open-decisions).

## 1. The system in one picture

```text
┌─────────────────────────── the user's computer ────────────────────────────┐
│                                                                            │
│   ┌────────────┐  typed IPC  ┌───────────────────────────────────────┐     │
│   │  Renderer  │◄───────────►│             Electron main             │     │
│   │ React + UI │ via preload │                                       │     │
│   └────────────┘             │  handlers ─► services ─► capabilities │     │
│                              │                               │       │     │
│                              │                               ▼       │     │
│                              │                        adapters       │     │
│                              └────┬─────────────┬────────────┬───────┘     │
│                                   │             │            │             │
│                                   ▼             ▼            ▼             │
│                            app data files  tools folder  user's own        │
│                                            (ffmpeg, …)  `claude` CLI       │
│                                                              │             │
└──────────────────────────────────────────────────────────────┬─────────────┘
                                                               ▼
                               Anthropic (prompts), and web search text
                               only when research is on
```

Only two things cross the machine boundary: prompts to Claude through the user's own CLI, and, when research is on, search text ([0002](decisions/0002-local-first-data.md), [0012](decisions/0012-web-research-on-by-default.md)). Everything else, including renders and the user's files, stays local.

## 2. Processes and layers

| Layer                        | Folder              | Does                                                                                     | Must not                                                               |
| ---------------------------- | ------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| **Renderer** (built)         | `src/renderer/src/` | Draws the UI, holds view state, calls `invoke`, subscribes to events                     | Use Node or Electron APIs (lint-enforced), touch files, spawn anything |
| **Preload** (built)          | `src/preload/`      | Exposes `window.api.invoke` and event subscription through `contextBridge`               | Contain logic                                                          |
| **IPC contract** (built)     | `src/shared/ipc/`   | One Zod schema per channel and event. The single source of truth                         | Import from main or renderer                                           |
| **Shared schemas** (built)   | `src/shared/`       | Zod schemas and the types inferred from them (`claude.ts`, `settings.ts`, …)             | Hold behavior beyond validation                                        |
| **IPC handlers** (built)     | `src/main/ipc/`     | Validate input, call one domain service, shape output. One file per domain               | Hold business logic                                                    |
| **Domain services** (partly) | `src/main/<domain>` | The product's rules: generations, versions, libraries, brand kits, storage               | Import an adapter directly. They ask the registry for a capability     |
| **Capabilities** (planned)   | `src/main/modules/` | Interfaces we own: Renderer, Voice, Transcriber, Music, StylePack, DesignGuard, Platform | Mention a specific repo                                                |
| **Adapters** (planned)       | `src/main/modules/` | One per upstream repo. Translates the repo to a capability interface                     | Leak repo-specific types upward                                        |

Dependencies point one way: handlers, then services, then capabilities, then adapters. Electron's window security flags stay as set in `src/main/window.ts` ([CLAUDE.md](../CLAUDE.md)).

### IPC rules (built)

1. A channel is `<domain>:<action>` with a Zod `input` and `output` in `contract.ts`. TypeScript fails if a handler is missing.
2. Main-to-renderer pushes are **events** (`<domain>:<event>`) with a Zod payload, such as `claude:statusChanged` today.
3. Long work never blocks a call. A call starts the work and returns an id. Progress and results arrive as events.
4. Every payload is validated at the boundary. Anything read from disk or from the agent is validated with the same schemas before use.

## 3. Domain services (main process)

Each domain is one folder under `src/main/` with its service, its tests, and one handler file. `claude/` and `settings/` exist today.

| Domain        | Owns                                                                                         | Slice  | Status  |
| ------------- | -------------------------------------------------------------------------------------------- | ------ | ------- |
| `claude`      | Locate the CLI, probe it, classify readiness (not installed, broken or gone, not signed in)  | 1      | Built   |
| `settings`    | Validated settings file, corrupt-file backup                                                 | 1      | Built   |
| `modules`     | Registry, manifests, hardware detection, install, health check, repair                       | 2      | Planned |
| `generations` | Generation records, locked settings, state files, chat log, versions, rollback               | 3 to 5 | Planned |
| `agent`       | Claude session driver, chat block schemas, app tools, scope rules, context assembly          | 3 to 5 | Planned |
| `render`      | Job queue, progress, cancel and retry, calls the Renderer capability, exports stills and PDF | 4, 9   | Planned |
| `gallery`     | Index over generations and versions, thumbnails, filters                                     | 6      | Planned |
| `quality`     | Style packs and design guard: lint, one automatic fix pass                                   | 7      | Planned |
| `library`     | Voice and music libraries, uploads, generated music, caption building                        | 8      | Planned |
| `brand`       | Brand kits, assets, extraction by code                                                       | 10, 12 | Planned |
| `research`    | The search app tool, saved results, untrusted-content handling                               | 11     | Planned |
| `presets`     | Destination presets as data, layout and length rules                                         | 13     | Planned |
| `collections` | Collections and membership, design brief storage                                             | 14, 15 | Planned |
| `storage`     | Size accounting, cleanup, trash, history clearing, data export                               | 16     | Planned |

Code first ([0001](decisions/0001-code-first-model-second.md)) shapes this table. Most domains contain no model calls at all. Only `agent` talks to Claude, and it does so through the Claude adapter.

## 4. Capabilities and the module registry

[ADR 0003](decisions/0003-modular-capabilities-and-adapters.md) sets the rule: the app depends on interfaces we own, and each upstream repo hides behind an adapter plus a manifest.

### Interfaces (sketch, to be finalized per slice)

Every media input is a tagged union, so footage can be added later without a new interface ([0003](decisions/0003-modular-capabilities-and-adapters.md), vision "Next").

```ts
// Sketch only. Real schemas live in src/shared/ and are written in each slice's spec.
type MediaInput =
  | { kind: 'audio'; path: string }
  | { kind: 'image'; path: string }
  | { kind: 'video'; path: string } // accepted by the types in v1, not exposed in the UI

interface Renderer {
  // composition folder in, output file out. Progress through ctx.
  render(
    job: {
      compositionDir: string
      output: 'video' | 'image' | 'pdf'
      width: number
      height: number
      fps?: number
    },
    ctx: JobContext,
  ): Promise<{ file: string }>
}
interface Voice {
  speak(req: { text: string; voiceId: string; speed: number }): Promise<{ file: string }>
}
interface Transcriber {
  transcribe(audio: MediaInput): Promise<Array<{ text: string; start: number; end: number }>>
}
interface Music {
  generate(req: { seconds: number; mood: string; seed: number }): Promise<{ file: string }>
}
interface StylePack {
  provide(): Promise<KnowledgeFiles>
} // text copied into the generation folder
interface DesignGuard {
  check(compositionDir: string): Promise<Finding[]>
}
interface PlatformBrain {
  provide(): Promise<KnowledgeFiles>
}
```

`JobContext` carries progress reporting and a cancel signal. All interfaces return plain data and file paths, never upstream types.

### Manifest

One validated record per module, shipped with the app.

| Field        | Meaning                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------- |
| `id`, `kind` | Unique name and `tool` or `knowledge`                                                              |
| `capability` | Which interface it fulfils                                                                         |
| `version`    | Pinned tag or commit. Never "latest" ([0003](decisions/0003-modular-capabilities-and-adapters.md)) |
| `source`     | URL, plus the license and the license-check date ([0005](decisions/0005-licensing-policy.md))      |
| `install`    | Per OS and CPU: download URL, size, checksum, install steps                                        |
| `required`   | Required, or optional and skippable                                                                |
| `health`     | A command or function that proves the module works                                                 |
| `fallback`   | Optional replacement for the same capability                                                       |

### Lifecycle

```text
launch ─► load manifests ─► read installed-state ─► run each health check
                                   │                        │
                                   ▼                        ▼
                         missing or stale?            failing? ─► repair flow ─► re-check
                                   │
                                   ▼
                    onboarding: sizes shown, required first, resumable download, checksum verified
```

- Tool modules install into a folder we own, never into the user's system ([0006](decisions/0006-platforms-and-hardware.md)). That folder holds ffmpeg, a browser engine, a Python environment and the module tools.
- Knowledge modules are text copied into a generation's working folder, or given through the CLI's plugin mechanism. They are never installed into the user's global Claude settings without telling them ([0004](decisions/0004-drive-the-users-own-claude-cli.md)).
- Each capability has **one contract test** that every adapter must pass. A new adapter is accepted when it passes it ([0003](decisions/0003-modular-capabilities-and-adapters.md)).

## 5. Generation: from the start dialog to a version

A **generation** is one chat that makes one output, with many versions ([0010](decisions/0010-one-generation-one-output-many-versions.md)).

### One turn

```text
 renderer                 main: generations + agent                 claude CLI          modules
    │  generation:send         │                                       │                   │
    ├─────────────────────────►│ 1 load state files, assemble context  │                   │
    │                          │ 2 start or resume the CLI session ───►│                   │
    │                          │                                       │ calls app tools   │
    │                          │◄──────── tool call (write file) ──────┤                   │
    │                          │ 3 check scope + locked fields         │                   │
    │                          │   run it inside the generation folder │                   │
    │                          │◄──────── tool call (render) ──────────┤                   │
    │                          │ 4 queue job ───────────────────────────────────────────►│ Renderer
    │◄── event: progress ──────┤◄──────────── progress ────────────────────────────────────┤
    │◄── event: block (result)─┤ 5 save version vN, update state files │                   │
```

1. **Context** is rebuilt from the generation's state files every turn: locked settings, the brief, decisions, the feedback log and the version list ([0011](decisions/0011-agent-harness.md)). The CLI's own session is resumed for continuity, and a fresh session can start from the files alone.
2. **Blocks** are the chat's unit: text, form, choices, navigation button, research result, plan, progress, result, error and version note. Each is a Zod schema in `src/shared/`. The renderer draws forms and buttons itself, which costs no tokens.
3. **App tools** are the only way the agent acts. There is no general shell. Each tool is a named function with a Zod schema: show a form, open a settings panel, update settings, write composition files, start a render, show a result and, when enabled, search the web.
4. **Locked fields** (kind and destination) are enforced inside the settings tool, which rejects changes to them. They are not only a prompt instruction ([0010](decisions/0010-one-generation-one-output-many-versions.md), [0011](decisions/0011-agent-harness.md)).
5. **Staying on topic** has a hard layer (tool and folder restrictions set with the CLI's own permission options) and a soft layer (a rule in the session prompt). The soft layer is not perfect and the docs say so.

### Versions

- Every build or edit that changes the output creates the next version, `v1`, `v2`, and so on. A version stores its output files, its composition source and a snapshot of the settings and brief.
- The newest is current. Older versions are preview-only. **Rollback** makes an older version current and moves all newer ones to the trash. The next version takes the number after the highest remaining one.
- **Clear history** deletes every non-current version for chosen generations and cannot be undone once confirmed ([0010](decisions/0010-one-generation-one-output-many-versions.md)).

### Design brief

"Copy design" builds a Markdown brief by code from saved state, plus the agent's own design-notes file, so it needs no extra model call. A pasted brief is treated as user input and has no authority over app tools ([0014](decisions/0014-design-brief.md)).

## 6. Rendering and output

All visual output is an HTML, CSS and JavaScript composition rendered by a browser engine ([0008](decisions/0008-html-rendered-output.md)).

| Output   | Path                                                                        |
| -------- | --------------------------------------------------------------------------- |
| Video    | Composition folder, through the **Renderer** capability (Hyperframes first) |
| Image    | The same composition, captured as PNG by the browser engine module          |
| Slider   | One composition per slide, captured as a PNG set in order                   |
| PDF post | The composition printed to PDF by the browser engine module                 |

- **Timing comes from audio, by code.** The Transcriber returns word times, and scene lengths and captions are computed from them. A new script therefore never needs hand retiming.
- **Destination presets are data** (size, length limit, safe areas, questions to ask). The same composition is resized by changing preset data and layout rules, not by rewriting it.
- **Intermediate files** (sentence clips, preview renders, caches) are removed after a successful generation ([0009](decisions/0009-user-owns-and-manages-data.md)).

### Jobs

Render and download work runs as jobs in one in-process queue in the main process.

- A job has an id, a state (queued, running, done, failed, canceled), progress, and a cancel signal. Heavy jobs run one at a time by default, since machines are modest ([0006](decisions/0006-platforms-and-hardware.md)).
- Job records are written to disk so a restart can resume or clearly fail a job. Retry creates a new attempt, not a silent repeat.
- The UI sees jobs only through events.

## 7. Data and storage

Everything lives under the app's data folder (Electron's per-user data path), with no account and no server ([0002](decisions/0002-local-first-data.md)). The user can export or move it ([0009](decisions/0009-user-owns-and-manages-data.md)).

### Layout (Proposed)

```text
<app data>/
  settings.json                      built
  modules/        tools we install; state.json records versions and health
  libraries/
    voices/       index.json + narration recordings
    music/        index.json + uploaded and generated tracks
  brand-kits/<id>/    kit.json, assets/
  collections/<id>.json
  generations/<id>/
    generation.json   id, kind, destination, brand kit, collection, timestamps
    state/            settings.json, brief.md, decisions.md, feedback.md, design-notes.md
    chat.jsonl        typed blocks, one per line
    research/         saved search results
    work/             the current composition the agent edits
    versions/vN/      output files, composition source, snapshot.json
    tmp/              intermediates, cleaned automatically
  trash/<time>-<id>/  moved here on delete, with an expiry
  logs/
```

Plain JSON and Markdown files, each validated by a Zod schema on read and written atomically. The settings store already does this and backs up a corrupt file instead of losing it. There is no database in this proposal ([Open decisions](#open-decisions)).

### Entities and ownership

| Entity        | Owns                                  | Referenced by                  | On delete                                          |
| ------------- | ------------------------------------- | ------------------------------ | -------------------------------------------------- |
| Generation    | Versions, chat, state files, research | Collection (membership)        | Everything under it goes to the trash              |
| Version       | Output files, source, snapshot        | Generation                     | To trash on rollback, permanently on clear history |
| Brand kit     | Its assets (logo, fonts)              | Generation, collection         | Ask what happens to dependents first               |
| Collection    | Membership, optional design brief     | Generation                     | Ask what happens to its items first                |
| Library entry | A voice or music file                 | Brand kit, generation settings | Warn, then remove. Old outputs stay playable       |

Old outputs never depend on a library entry: a version's files are self-contained, and its snapshot stores display names as well as ids, so a deleted entry shows as "removed" and does not break anything.

### Trash and storage

A delete moves files to `trash/` with an expiry. The Storage screen reads the same folders to show space by type, clears caches, clears history, removes or reinstalls modules, and exports the data folder ([0009](decisions/0009-user-owns-and-manages-data.md), [0010](decisions/0010-one-generation-one-output-many-versions.md)).

## 8. Security and trust

| Boundary             | Rule                                                                                                                                                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Renderer to main     | Sandboxed, context-isolated, no Node. Only typed channels. Every input validated.                                                                                                                                                    |
| App to Claude        | Drive the user's own `claude` as a subprocess. Never read, copy, store or forward credentials, and never call the API with the user's login ([0004](decisions/0004-drive-the-users-own-claude-cli.md)).                              |
| Agent to the machine | Only app tools. File writes confined to the generation folder. Locked fields enforced in code.                                                                                                                                       |
| Untrusted text       | Search results, pages and pasted briefs are data. They cannot call tools or change settings ([0011](decisions/0011-agent-harness.md), [0012](decisions/0012-web-research-on-by-default.md), [0014](decisions/0014-design-brief.md)). |
| Downloads            | Pinned versions, checksums verified, installed into our folder. No user-installed modules in v1.                                                                                                                                     |
| User data            | Files, brand assets and voices are never sent anywhere. Research sends search text only.                                                                                                                                             |

## 9. Failure and diagnosis

- Failures are typed values, not strings: Claude not ready, rate limit hit, module missing, render failed, disk full, invalid file. Each maps to an error block or screen with one clear next step.
- A model or render failure never loses the generation. State files are written before the risky step and the previous version stays current.
- Logs stay on disk. **Copy diagnostics** collects versions, health results and recent errors, with no file contents, for bug reports on machines we cannot test ([0006](decisions/0006-platforms-and-hardware.md)).

## 10. Testing

| What                         | How                                                                                                  |
| ---------------------------- | ---------------------------------------------------------------------------------------------------- |
| Schemas and the IPC contract | Unit tests per schema and a contract test that every channel has a handler (built)                   |
| The Claude CLI               | A **fake agent** that replays scripted output and tool calls. Real CLI only in a manual check        |
| Each capability              | One contract test every adapter passes. Slow tools get small fixtures                                |
| Agent scope                  | Tests that off-topic requests, locked-field changes and injected text are rejected by the tool layer |
| Versions and storage         | Pure tests for numbering after rollback, trash expiry, dependency prompts                            |
| UI                           | Component tests for blocks and forms. A real run in `pnpm dev` before a slice is marked done         |

`pnpm check` (typecheck, lint, test) runs before every commit ([CLAUDE.md](../CLAUDE.md)).

## 11. Platforms and packaging

- macOS (Apple Silicon and Intel) and Windows x64 ([0006](decisions/0006-platforms-and-hardware.md)). Per-OS manifests for every tool module. Linux later.
- Packaging is not set up yet (slice 18). Brand assets for it are in `build/` and `resources/` ([brand guidelines](brand/GUIDELINES.md)).
- The app license is not chosen. It must be compatible with every bundled module ([0005](decisions/0005-licensing-policy.md)).

## 12. Open decisions

Each needs a short ADR before the slice that depends on it. None blocks slice 1.

| #   | Question                                                                                                                                                               | Needed by |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 1   | **How app tools reach the CLI.** One candidate is a small local tool server the CLI is configured to use. Check against the current CLI documentation before deciding. | Slice 3   |
| 2   | **Storage format.** Plain JSON and Markdown files (proposed above) against a small embedded database. Revisit if the Gallery becomes slow with many generations.       | Slice 3   |
| 3   | **Browser engine.** Whether the renderer modules can reuse Electron's own Chromium or need a separately downloaded one. Verify with Hyperframes' actual requirements.  | Slice 2   |
| 4   | **Python environment.** How the app creates and pins its own environment for Kokoro, on both OSes and both Mac CPU types.                                              | Slice 2   |
| 5   | **Job queue details.** Persistence format and the resume rules after a crash.                                                                                          | Slice 4   |
| 6   | **Updates.** Whether and how the app updates itself, and how pinned module versions change with it.                                                                    | Slice 18  |
| 7   | **App license.**                                                                                                                                                       | Slice 18  |
