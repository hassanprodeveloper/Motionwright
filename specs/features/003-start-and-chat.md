---
id: 003
title: Start and chat
status: draft # draft | approved | in-progress | done
---

## Goal

The user starts a generation (kind and destination, locked), answers the app's settings form, and chats with the agent, which asks follow-up questions and proposes a plan.

## User stories

- As a creator, I want to pick what I am making once, so that the agent never drifts into something else.
- As a creator, I want the first message to be a form, so that I answer in seconds instead of a long chat.
- As a creator, I want the agent to remember my corrections, so that it does not repeat mistakes.

## Acceptance criteria

- [ ] New opens a start dialog listing destinations grouped by kind; confirming creates the generation with kind and destination locked.
- [ ] The chat opens with an app-drawn settings form (description, style placeholder, voice, music; brand kit field disabled until slice 10). Submitting saves settings and sends them to the agent.
- [ ] The agent's replies stream into the chat as typed blocks: text, form, choices, navigation button, plan, error.
- [ ] A plan block has Approve and Request changes. Approve only records the decision in this slice (building is slice 4).
- [ ] The header shows the locked kind and destination as chips. The agent's update-settings tool rejects any change to them (tested).
- [ ] The agent acts only through app tools; it has no shell, no file or web tools (CLI flags enforce this, tested by inspecting the spawn arguments).
- [ ] Per-generation state files exist and are updated: `settings.json`, `brief.md`, `decisions.md`, `feedback.md`, `chat.ndjson`. A compact context summary built by code is sent every turn.
- [ ] Closing and reopening the app restores the chat and continues the same CLI session; a lost session is rebuilt from the state files.
- [ ] Not installed, broken and not signed-in states block sending and link to the readiness screen; a CLI failure shows an error block with Retry.
- [ ] Cancel stops the running turn.
- [ ] All of the above except the real CLI run are covered by tests using a fake agent. The real CLI path has a spawn-arguments test and a manual run.

## Design

- **Capability (ADR 0003): `Agent`** in `src/main/agent/port.ts`: `runTurn({generation, context, message, signal}) -> AsyncIterable<AgentEvent>`. `AgentEvent` = `{type:'block', block}` | `{type:'done', sessionId?}` | `{type:'error', error}`. One contract test suite runs against every adapter. Adapters: `FakeAgent` (scripted, for tests and demos) and `ClaudeCliAgent`.
- **App tools** (`src/shared/agent-tools.ts`, Zod input per tool): `show_form`, `show_choices`, `show_plan`, `open_panel` (voices, music, brand-kit), `update_settings({patch})`, `record_decision`, `record_feedback`. Executed in main by `agent/tools.ts`, which validates input and enforces locked fields. Build tools (`write_files`, `render`, `show_result`) arrive in slice 4.
- **Blocks** (`src/shared/blocks.ts`): discriminated union on `type`: `text`, `form`, `choices`, `navigation`, `plan`, `error`. Other ADR 0011 types are added by their slices (progress and result: 4; version note: 5; research: 11). Forms and buttons are drawn by the app and cost no tokens.
- **Generation** (`src/shared/generation.ts`): `Kind` (video, image, slider, pdf), `Destination` (minimal list: youtube-video, youtube-short, instagram-reel, instagram-post, instagram-carousel, linkedin-post, linkedin-document, ad; full presets in slice 13), `Generation` record. Folder: `<userData>/data/generations/<id>/`.
- **Claude CLI adapter** (`src/main/agent/claude-cli.ts`), flags per Kine's verified set: `-p --input-format stream-json --output-format stream-json --verbose --session-id|--resume --tools "" --permission-mode dontAsk --safe-mode --strict-mcp-config --mcp-config <ours> --allowedTools mcp__motionwright__* --append-system-prompt-file`; env without `ANTHROPIC_API_KEY` and `ANTHROPIC_AUTH_TOKEN`. Session prompt carries the scope rule (decline unrelated requests in one line). It is a soft layer; the docs say so.
- **UI:** `StartDialog`, `ChatPage` (header chips, message list, composer, cancel), block renderers (`TextBlock`, `FormBlock`, `ChoicesBlock`, `PlanBlock`, `ErrorBlock`). Astryx components; read `docs/UI-ASTRYX.md` first. Wireframes `#new`, `#generation`.
- **IPC:** `generations:create`, `generations:list`, `generations:get`, `chat:send` (user message, form submission or choice), `chat:cancel`, `chat:history`; event `chat:event` (`{generationId, block | status}`).
- **Data:** state files above; `chat.ndjson` is the source of truth for the transcript. The context summary (settings, brief, decisions, last feedback, version list) is built by code, capped in size.
- **New dependency (to confirm in the task):** `@modelcontextprotocol/sdk` for the in-app tool server (see open question 1). No other.

## Out of scope

- Building or rendering (slice 4), versions and rollback (5), Gallery (6), brand kits (10), web research (11), design briefs (14). Gallery shows nothing new yet; Home lists generations simply.

## Tasks

- [ ] Block, tool, generation and destination schemas + tests
- [ ] State files and context summary builder + tests
- [ ] `Agent` port, `FakeAgent`, contract test suite
- [ ] App tools with locked-field enforcement + tests (kind and destination rejected)
- [ ] Chat service: turn loop, persistence, resume, cancel + tests with `FakeAgent`
- [ ] IPC channels, handlers, `chat:event`
- [ ] Start dialog and Home list
- [ ] Chat page, header chips, composer; text, error and navigation blocks
- [ ] Form block, choices block and plan block
- [ ] `ClaudeCliAgent`: spawn arguments, stream parsing, in-app MCP tool server, session rebuild + tests (fake `claude` script)
- [ ] Error states and Retry; manual run with the real CLI; mark spec done

## Open questions (need a decision before approval)

1. **How the agent calls app tools.** ADR 0011 says tools are "exposed to the Claude CLI". Recommendation: a small MCP server inside the app (localhost HTTP, random port, per-session token), passed with `--mcp-config` and `--strict-mcp-config`. It gives real tool calls and agent loops (needed for build and fix in slice 4) while every built-in tool stays off. Alternative: no tools at all; the agent returns blocks and tool requests as structured output and the app runs them, feeding results into the next turn. That is simpler and fully deterministic, but costs more turns and cannot loop natively. Kine deferred this choice for its V1.
2. **Minimum CLI version.** Kine verified its flag set on 2.1.330 and treats older as unverified. Recommendation: the same minimum, with a new `outdated` readiness state and an "update Claude Code" step, added in this slice's error-states task.
