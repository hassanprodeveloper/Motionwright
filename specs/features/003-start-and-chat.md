---
id: 003
title: Start and chat
status: done # draft | approved | in-progress | done
---

## Goal

The user starts a generation (kind and destination, locked), answers the app's settings form, and chats with the agent, which asks follow-up questions and proposes a plan.

## User stories

- As a creator, I want to pick what I am making once, so that the agent never drifts into something else.
- As a creator, I want the first message to be a form, so that I answer in seconds instead of a long chat.
- As a creator, I want the agent to remember my corrections, so that it does not repeat mistakes.

## Acceptance criteria

- [x] New opens a start dialog listing destinations grouped by kind; confirming creates the generation with kind and destination locked.
- [x] The chat opens with an app-drawn settings form (description, style placeholder, voice, music; no brand kit field yet; it arrives with slice 10). Submitting saves settings and sends them to the agent.
- [x] The agent's replies stream into the chat as typed blocks: text, form, choices, navigation button, plan, error.
- [x] A plan block has Approve and Request changes. Approve only records the decision in this slice (building is slice 4).
- [x] The header shows the locked kind and destination as chips. The agent's update-settings tool rejects any change to them (tested).
- [x] The agent acts only through app tools; it has no shell, no file or web tools (CLI flags enforce this, tested by inspecting the spawn arguments).
- [x] Per-generation state files exist and are updated: `settings.json`, `brief.md`, `decisions.md`, `feedback.md`, `chat.ndjson`. A compact context summary built by code is sent every turn.
- [x] Closing and reopening the app restores the chat and continues the same CLI session; a lost session is rebuilt from the state files.
- [x] Not installed, broken and not signed-in states block sending and link to the readiness screen; a CLI failure shows an error block with Retry.
- [x] Cancel stops the running turn.
- [x] All of the above except the real CLI run are covered by tests using a fake agent. The real CLI path has a spawn-arguments test and a manual run.

## Design

- **Capability (ADR 0003): `Agent`** in `src/main/agent/port.ts`: `runTurn({generation, context, message, signal}) -> AsyncIterable<AgentEvent>`. `AgentEvent` = `{type:'block', block}` | `{type:'done', sessionId?}` | `{type:'error', error}`. One contract test suite runs against every adapter. Adapters: `FakeAgent` (scripted, for tests and demos) and `ClaudeCliAgent`.
- **App tools** (`src/shared/agent-tools.ts`, Zod input per tool): `show_form`, `show_choices`, `show_plan`, `open_panel` (voices, music, brand-kit), `update_settings({patch})`, `record_decision`, `record_feedback`. Executed in main by `agent/tools.ts`, which validates input and enforces locked fields. Build tools (`write_files`, `render`, `show_result`) arrive in slice 4.
- **Blocks** (`src/shared/blocks.ts`): discriminated union on `type`: `text`, `form`, `choices`, `navigation`, `plan`, `error`. Other ADR 0011 types are added by their slices (progress and result: 4; version note: 5; research: 11). Forms and buttons are drawn by the app and cost no tokens.
- **Generation** (`src/shared/generation.ts`): `Kind` (video, image, slider, pdf), `Destination` (minimal list: youtube-video, youtube-short, instagram-reel, instagram-post, instagram-carousel, linkedin-post, linkedin-document, ad; full presets in slice 13), `Generation` record. Folder: `<userData>/data/generations/<id>/`.
- **Claude CLI adapter** (`src/main/agent/claude-cli.ts`), flags per Kine's verified set: `-p --input-format stream-json --output-format stream-json --verbose --session-id|--resume --tools "" --permission-mode dontAsk --setting-sources "" --disable-slash-commands --strict-mcp-config --mcp-config <ours> --allowedTools mcp__motionwright__* --append-system-prompt-file`; env without `ANTHROPIC_API_KEY` and `ANTHROPIC_AUTH_TOKEN`. Session prompt carries the scope rule (decline unrelated requests in one line). It is a soft layer; the docs say so.
- **UI:** `StartDialog`, `ChatPage` (header chips, message list, composer, cancel), block renderers (`TextBlock`, `FormBlock`, `ChoicesBlock`, `PlanBlock`, `ErrorBlock`). Astryx components; read `docs/UI-ASTRYX.md` first. Wireframes `#new`, `#generation`.
- **IPC:** `generations:create`, `generations:list`, `generations:get`, `chat:send` (user message, form submission or choice), `chat:cancel`, `chat:history`; event `chat:event` (`{generationId, block | status}`).
- **Data:** state files above; `chat.ndjson` is the source of truth for the transcript. The context summary (settings, brief, decisions, last feedback, version list) is built by code, capped in size.
- **New dependency (to confirm in the task):** `@modelcontextprotocol/sdk` for the in-app tool server (see open question 1). No other.

## Out of scope

- Building or rendering (slice 4), versions and rollback (5), Gallery (6), brand kits (10), web research (11), design briefs (14). Gallery shows nothing new yet; Home lists generations simply.

## Tasks

- [x] Readiness: `outdated` state (minimum 2.1.330) and shared install/update command module + tests
- [x] Readiness: `claude:install`, `claude:update`, `claude:openTerminal` channels, service and tests with a fake runner
- [x] Readiness: not-installed, outdated and not-signed-in screens with Install, Update, Open Terminal and Copy command
- [x] Block, tool, generation and destination schemas + tests
- [x] State files and context summary builder + tests
- [x] `Agent` port, `FakeAgent`, contract test suite
- [x] App tools with locked-field enforcement + tests (kind and destination rejected)
- [x] Chat service: turn loop, persistence, resume, cancel + tests with `FakeAgent`
- [x] IPC channels, handlers, `chat:event`
- [x] Start dialog and Home list
- [x] Chat page, header chips, composer; text, error and navigation blocks
- [x] Form block, choices block and plan block
- [x] `ClaudeCliAgent`: spawn arguments, stream parsing, in-app MCP tool server, session rebuild + tests (fake `claude` script)
- [x] Error states and Retry; manual run with the real CLI; mark spec done

## Findings during build

- `--safe-mode` also drops our `--mcp-config` server (verified on CLI 2.1.337), so it is not used. Isolation from the user's own setup is `--setting-sources ""`, `--disable-slash-commands` and `CLAUDE_CODE_DISABLE_CLAUDE_MDS=1`. Verified on the real CLI: the agent sees exactly our seven tools and does not see the user's global CLAUDE.md (without these it did). Plugin-defined hooks are not covered.
- IPC uses `chat:open` (returns the transcript and creates the start form on first open) instead of `chat:history`.
- The start form has no brand kit field yet (slice 10 adds it).

## Decisions (owner, 2026-12-09)

1. **App tools via an in-app MCP server** (localhost, random port, per-session token) with `--mcp-config` and `--strict-mcp-config`; every built-in tool stays off.
2. **Minimum Claude CLI version 2.1.330**, with an `outdated` readiness state.
3. **Use the user's installed CLI; install it from the app when missing** (amends slice 1, built first, tasks marked "readiness" above): Anthropic's official installer is run from a button after the user confirms, user-level, no admin (`curl -fsSL https://claude.ai/install.sh | bash` on macOS; `irm https://claude.ai/install.ps1 | iex` in PowerShell on Windows; docs: code.claude.com/docs/en/setup). The installer shows no progress, so the UI shows a busy state. If it fails, the screen guides the user: Open Terminal and Copy command buttons, paste, then Re-check. Sign-in and `claude update` follow the same pattern (button first, Terminal steps as fallback). The command strings live in one shared module used by the UI (display, copy) and main (run).
