# Motionwright harness architecture

Status: Accepted 2026-12-11 · PRD: `docs/PRD.md` · ADRs 0020–0023 · Build: `docs/BUILD-PLAN.md`
Sources: `docs/research/harness-*.md`, `tool-context-management.md`.

## Principle

The **harness** owns everything product-specific; the **engine** (Claude CLI, later others) only runs a turn. No engine-specific code outside `src/main/engine/<id>/`.

## Components

```
Renderer: SessionSidebar · SessionTabs · Chat · ArtifactPanel · JobQueueSheet (bottom bar)
   │ IPC (sessions:*, chat:*, jobs:*)  ── events: seq-numbered, replayable
Main:
  SessionService   session.json (state) + chat.ndjson (append-only audit log)
  TurnRunner       builds "bearings" (brand kit, brief, plan, loaded packs) → Engine.runTurn → items
  Engine port      runTurn / resume / cancel / capabilities; adapters: claude-cli (now), acp (later)
  ToolHost (MCP)   core tools + tools_find/tools_load/tools_run + session-loaded tools (list rebuilt per turn)
  Catalog          manifests (name, version, hash, summary, keywords, risk, requires), search, tombstones
  Packs            video · image-design · logo · brand-kit · audio · research · studio (core) · jobs (free tier first)
  OutputStore      outputs + versions per session; gallery/collections read across sessions
  JobQueue         lanes per kind (render, still, voice, later model-api), persisted, sized to device
  Library          element library, @-mention resolution
```

## Composition root

`src/main/harness/compose/` is the one place that builds every service and wires the ports together (core, assets, jobs, tools, packs, turns, handlers, engine). `createHarness` in `compose/index.ts` returns the IPC handlers plus `boot` (`wipeLegacyData → queue.recover → bootHarness → startAutoResume`) and `stop`. Other folders import only ports, never each other's concrete services.

## Kernel contracts

The cross-cutting schemas and ports are listed in `docs/BUILD-PLAN.md` (Kernel). Code paths: `src/shared/{sessions,engine,jobs,outputs,elements,chat-blocks,session-events}.ts`, `src/shared/tools/manifest.ts`, `src/main/engine/port.ts`, `src/main/tools/types.ts`, `src/main/harness/ports.ts`.

## Key flows

- **Turn:** user msg → TurnRunner injects bearings from `session.json` (not chat history, survives compaction) → engine streams → normalised items (thread → turn → item: start/delta/complete) → UI.
- **Tool loading:** a session starts with core tools (≤ 10) + discovery tools. Agent calls `tools_find(query)` → short cards → `tools_load(names)` (returns the pack skill on first load); loaded tools are listed from the next turn, `tools_run` covers the current turn. Core tools and system prompt fixed per session (cache-safe).
- **Long jobs:** a tool enqueues and returns `{jobId, position}` immediately; the agent ends its turn. On completion the harness sends a `<background-result>` message that resumes the session (`--resume`). Jobs persist; those running at a crash become `interrupted`. Per-session pending cap.
- **Verify loop:** creative tools return handles + small previews. `verify_*` tools run code checks (overflow, safe area, contrast, timing, brand palette) then return a contact sheet. Capped at 3 passes.
- **Queue UX:** bottom-bar button → sheet listing every job: session, step, status. Sessions show one status set: working · needs you · done · failed · idle (Orca model). Stale "working" resets on boot.
- **Messages mid-turn:** "steer now" vs "queue for later" (exists today).

## Reuse vs build

| Need | Choice |
|---|---|
| Engine swap | Own `Engine` port. Claude CLI adapter now. Add ACP (`@agentclientprotocol/sdk`, Apache-2.0) adapter for Codex/Gemini/OpenCode later. |
| Raw-API engines (DeepSeek) | `pi-agent-core`/`pi-ai` (MIT) or Vercel `ai` (Apache-2.0) behind the same port, later |
| Tool serving | Existing in-process HTTP MCP server (opencode does the same) |
| Catalog search | MiniSearch (MIT) |
| Queue | New lane queue in `src/main/jobs/` (W3), porting process code from the old `render/queue.ts` via `git show main:`; p-queue (MIT) optional |
| Storage | JSONL + JSON files (ADR 0002); no native SQLite |
| Compaction | Engine's own; our state lives in `session.json` |
| Not allowed | `@anthropic-ai/claude-agent-sdk` (proprietary, needs ADR 0005 approval); Mastra/LangGraph in main; AGPL apps (ideas only) |

## Decisions (accepted 2026-12-10; user said to take the recommended option where unanswered)

1. Engine is the **Claude Code CLI**, not the Agent SDK (proprietary). Other engines come later as adapters.
2. Jobs the agent is waiting on auto-resume the session; others mark it "needs you".
3. ACP adapter is deferred until a second engine is added.
4. Max 3 concurrent agent turns across sessions (setting).
5. Brand palette/fonts enforced by verify tools; the rest of the kit is advisory.
6. All jobs persist; only remote (paid) jobs are re-polled after restart.
