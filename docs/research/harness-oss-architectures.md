# Open-source agent harness architectures (checked 2026-12-10)

Question: how are today's open-source agent harnesses built, and what should Motionwright (spec 046) copy, avoid or depend on?

Motionwright is an Electron app with these needs:
- It is engine-agnostic: Claude CLI first, then Gemini, Codex and DeepSeek adapters.
- It owns its tool catalog and loads tools on demand.
- It has a global job queue and a multi-session sidebar with tabs.

Tool search and deferral are already covered in `docs/research/tool-context-management.md`, so this file does not repeat them.

**Method.** Every repo was shallow-cloned at HEAD on 2026-12-10 and read from source. Facts marked **UNVERIFIED** were inferred and not seen in code.

**Paths.** Paths are relative to each repo root. Turn one into a URL as `https://github.com/<repo>/blob/main/<path>`.

**Licence rule** (ADR 0005/0015): MIT or Apache-2.0 code may be reused. GPL and AGPL code is for ideas only.

Two notes on repo names and focus:
- Several repos have moved. `sst/opencode` is now `anomalyco/opencode`, `block/goose` is now `aaif-goose/goose`, and `badlogic/pi-mono` is now `earendil-works/pi`. GitHub redirects the old names.
- OpenHands' main repo is now **Agent Canvas**, an Electron UI. The agent core lives in `OpenHands/software-agent-sdk`.

## 1. Inventory

| Project | Repo | Licence | Language | Stars / last push | Reuse? |
|---|---|---|---|---|---|
| opencode | anomalyco/opencode | MIT | TS (Effect v4, Bun first) | 232k / 2026-12-10 | Yes. npm `@opencode/*` 2.5.1 |
| Codex CLI | openai/codex | Apache-2.0 | Rust (+ TS SDK) | 138k / 2026-12-10 | Yes. `@openai/codex-sdk` 0.175.0 |
| Goose | aaif-goose/goose | Apache-2.0 | Rust + Electron UI | 57k / 2026-12-10 | Yes. `@aaif/goose-acp-client` 1.62.0 |
| OpenHands Agent Canvas | OpenHands/OpenHands | MIT (ee dirs excluded) | TS / Electron | 95k / 2026-12-10 | Ideas (UI over a Python server) |
| OpenHands SDK | OpenHands/software-agent-sdk | MIT | Python | 1.5k / 2026-12-10 | Ideas (Python) |
| Cline | cline/cline | Apache-2.0 | TS (SDK under `sdk/packages`) | 72k / 2026-12-10 | Yes (code to adapt) |
| Aider | Aider-AI/aider | Apache-2.0 | Python | 50k / **2026-05-22** (stale) | Ideas |
| Pi | earendil-works/pi | MIT | TS | 127k / 2026-12-10 | Yes. `@earendil-works/pi-*` 1.9.0 |
| mini-swe-agent | SWE-agent/mini-swe-agent | MIT | Python | 10k / 2026-12-08 | Ideas |
| Claude Agent SDK (TS) | anthropics/claude-agent-sdk-typescript | **Proprietary** (Anthropic Commercial ToS; repo has no source) | TS + bundled CLI | 2k / 2026-12-09 | Allowed as a dependency; cannot be vendored |
| Vercel AI SDK | vercel/ai | Apache-2.0 | TS | 28k / 2026-12-10 | Yes. `ai` 7.1.4, `@ai-sdk/harness` 1.0.206 |
| Mastra | mastra-ai/mastra | Apache-2.0, except `ee/` dirs | TS | 30k / 2026-12-10 | Yes, outside `ee/`. `@mastra/core` 1.89.0 |
| LangGraph | langchain-ai/langgraphjs (Py: langchain-ai/langgraph) | MIT | TS / Python | 3.5k (Py 46k) / 2026-12-10 | Yes. `@langchain/langgraph` 1.7.8 |
| ACP (Agent Client Protocol) | agentclientprotocol/agent-client-protocol, typescript-sdk, claude-agent-acp | Apache-2.0 | Spec + TS | 4.9k / 2026-12-10 | Yes. `@agentclientprotocol/sdk` 2.14.0, `claude-agent-acp` 0.117.0, `codex-acp` 2.13.0 |

Versions and licences come from `npm view` on 2026-12-10. ACP was added to the list because four of the projects (Goose, OpenHands, Mastra, AI SDK) now use it as their engine boundary.

## 2. Per-project findings

### opencode (MIT, TS/Effect)
The runtime moved to `packages/core/src` (the old `packages/opencode/src` layout is gone).

1. **Loop**
   - `session/runner/llm.ts`: `drain → advanceToStep → runStep`.
   - Step outcomes: `Completed | Retry | OutputLimit | Compacted | …`.
   - Turns are serialised per session by `session/run-coordinator.ts`.
   - A "write-ahead claim" in SQLite lets a crashed turn resume on restart (`session/execution/restart.ts`).
   - The step-limit prompt keeps the tool definitions but sets `toolChoice:"none"`, so the cache survives.
   - Steering uses a **durable inbox** (`session/inbox.ts`, delivery `queue | steer`). Steers are taken at step boundaries; queued prompts wait until the session is idle.
2. **Engines**
   - Its own `@opencode/ai` package has about 55 wire protocols and 40 providers. An AI-SDK `LanguageModelV3` path also exists.
   - **It wraps Claude as a provider** (`plugin/provider/claude-agent/`):
     - `query-options.ts` sets `tools: []`, `permissionMode:"dontAsk"` and `allowedTools:["mcp__opencode__*"]`.
     - opencode's own tools are served from an in-process MCP server marked `_meta "anthropic/alwaysLoad"` (`tools/server.ts`).
     - Each call is parked in `tools/pending.ts` until opencode's runner executes it.
     - `sync/decide.ts` fingerprints opencode's history against Claude's transcript to choose fresh, continue, catch-up or fork.
3. **Tools**
   - `tool.ts` defines `{name, description, input/output: Effect Schema, execute}`. Registrations are scoped transforms, so the last one wins and disposing it reveals the one before.
   - Permissions are rules `{action, resource glob, effect allow|ask|deny}`, layered agent → session → saved (`permission.ts`). Each tool asserts its own permission.
   - Most tools are routed through CodeMode (`@opencode/codemode`).
4. **Sessions**
   - SQLite via drizzle, event-sourced: bus events carry a per-aggregate `seq` and are projected into tables (`session/projector.ts`).
   - `Session.fork` creates a new session from a boundary. History is linear within one session.
5. **Context**
   - `session/compaction.ts` has three triggers: auto (ceiling = window minus reserve), overflow and manual.
   - A summary is **precomputed in the background** before the threshold is reached (`compaction-background.ts`).
   - Shell output is capped: the full text goes to a file and the tool returns the tail plus the path.
6. **Sub-agents.** `tool/plugin/subagent.ts` runs a child session that is *always background*. It returns `{sessionID, status:"running"}` and later posts a `<background-result kind="subagent">` message into the parent.
7. **Events**
   - Typed persisted bus (`bus.ts`) with events such as `session.text.delta`, `session.tool.called|progress|success|failed`, `session.inbox.*` and `session.compaction.*`.
   - Exposed over HTTP + SSE (`server/src/handlers/event.ts`) with an OpenAPI contract (`protocol/openapi.json`).
   - The Electron desktop app runs the CLI as a sidecar and uses IPC-RPC (`desktop/src/main/service/desktop-cli.ts`).
8. **Extensions.** Plugin hooks (`tool execute.before/after`, `session prompt`, `permission evaluate`, …), `SKILL.md` skills, commands, automations and GUI pane plugins.
9. **Async jobs**
   - `job.ts` (`Job.Service`: start, wait, background, cancel, recovery record) covers shell, image, video, subagent and codemode jobs.
   - `tool/plugin/video-generate.ts` runs as a background job and tells the model not to poll.
   - When a job finishes, a `<background-result>` inbox message **wakes the session** (`session/background-result.ts`). There is a `cancel` tool.

Size: `session/` is about 19k lines and the runner about 2.5k. Effect v4 makes embedding it in Electron main hard (UNVERIFIED); opencode's own desktop app runs it as a sidecar.

### Codex CLI (Apache-2.0, Rust)
1. **Loop**
   - Submission queue and event stream: `Op` enum (`codex-rs/protocol/src/protocol.rs`), `submission_loop` (`core/src/session/handlers.rs`), `run_turn` (`core/src/session/turn.rs`).
   - A turn continues while the model made tool calls or new input is pending.
   - Mid-turn input goes to `pending_input` (`core/src/session/input_queue.rs`) and is drained before each sampling step. On the wire this is `turn/steer`.
2. **Engines.** `trait ModelProvider` (`model-provider/src/provider.rs`). `WireApi` is Responses only. Codex wraps no other CLI; other harnesses wrap *it*.
3. **Tools**
   - `core/src/tools/{router,registry,orchestrator,spec_plan}.rs`: the orchestrator runs approval → sandbox choice → run → retry.
   - **Client-defined tools**: `DynamicToolSpec{name, description, input_schema, defer_loading}` (`protocol/src/dynamic_tools.rs`). A call reaches the client as the JSON-RPC request `item/tool/call`.
   - Approvals: `AskForApproval`. OS sandbox: `SandboxPolicy` with read-only, workspace-write or full access.
   - `guardian/` is an LLM auto-approval reviewer.
4. **Sessions**
   - One JSONL "rollout" per thread: `~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl` (`rollout/src/recorder.rs`).
   - Storage sits behind `trait ThreadStore` (create, resume, append, fork, revert, list). SQLite holds metadata.
5. **Context**
   - `core/src/compact.rs` with the prompt `prompts/templates/compact/prompt.md` ("CONTEXT CHECKPOINT COMPACTION … handoff summary").
   - Auto-compaction runs at `model_auto_compact_token_limit`, plus an async background pre-compaction.
   - Exec output is capped at 10k tokens.
6. **Sub-agents.** `spawn_agent / send_input / wait_agent / close_agent` (v1) and a `multi_agents_v2` set. Each child is a full thread.
7. **Events (best wire model found)**
   - The app-server speaks JSON-RPC over stdio, unix socket or WebSocket (`app-server-protocol/src/protocol/v2/*`). TS and JSON Schema are generated with `ts-rs` and `schemars`.
   - Thread → Turn → Item: `item/started → …/delta → item/completed`.
   - Server→client requests carry approvals, `item/tool/call` and user input.
   - It also has a server-side prompt queue (`thread/queue/add|reorder|…`).
   - `codex exec --experimental-json` emits JSONL `ThreadEvent`s; `@openai/codex-sdk` wraps that.
8. **Extensions.** AGENTS.md chain (`core/src/agents_md.rs`), `SKILL.md` skills (`codex-rs/skills`), hooks (`hooks/src/events/*`: pre/post tool use, permission request, stop, compact…) and a plugin marketplace (`core-plugins/`).
9. **Async jobs.** Unified exec keeps up to 64 PTYs alive; the model polls with `write_stdin`. RPCs `thread/backgroundTerminals/list|terminate`. No completion is pushed into the turn (UNVERIFIED that none exists).

### Goose (Apache-2.0, Rust + Electron)
1. **Loop**
   - A pipeline of `Operation`s around inference (`crates/oi-kit-agent/src/machine.rs`; order in `crates/goose/src/agents/state_machine_builder.rs`): Compaction → ToolApproval → ToolDeferral → Steer → MaxTurns → … → Inference.
   - Operations store notes in message metadata, so the pipeline can be rebuilt from the saved conversation.
2. **Engines**
   - `Provider` trait (`crates/oi-kit-provider-types/src/base.rs`) with `stream`, `resume(session_id)` and `provider_session_id()`.
   - **CLI wrappers**: `providers/claude_code.rs` (deprecated in favour of ACP).
     - It keeps one persistent `claude --input-format stream-json --output-format stream-json` process and sends only the newest user message.
     - Goose extensions go in through `--mcp-config <tmp> --strict-mcp-config` (lines 392-393).
     - Approvals use `--permission-prompt-tool stdio` with `can_use_tool` control requests.
   - The same pattern exists for `gemini_cli.rs`, `cursor_agent.rs` and `codex.rs`.
   - **Current direction is ACP**: `claude_acp.rs`, `codex_acp.rs`, `copilot_acp.rs`, `pi_acp.rs`. `acp/provider.rs` passes goose's extensions as `NewSessionRequest.mcp_servers`.
3. **Tools**
   - Everything is an MCP tool; `ExtensionConfig` is builtin, platform or external (stdio or streamable HTTP).
   - `ToolDeferral` lists tools by name until the model calls `enable_tools`. `ExpiredTools` rejects calls to tools no longer advertised.
   - Modes Auto, Approve and SmartApprove (an LLM judge), plus per-tool `AlwaysAllow | AskBefore | NeverAllow`.
4. **Sessions.** SQLite with sqlx in WAL mode (`session/session_manager.rs`): `copy_session` forks, `truncate_conversation`, search, and `SessionType::Scheduled`.
5. **Context**
   - Compaction at 80% of the context limit (`oi-kit-context-management`); the summary is structured JSON.
   - Messages carry `user_visible` and `agent_visible` flags, so compacted turns stay visible in the UI but are hidden from the model.
   - `ToolPairCompaction` summarises old tool call/result pairs.
   - Responses over 200k characters are written to a file.
6. **Sub-agents.** The `summon` extension's `delegate{instructions, source, provider, model, max_turns, resume}` can switch the provider per delegate. Concurrency is capped by `GOOSE_MAX_CONCURRENT_SUBAGENTS`.
7. **Events.** The Electron UI spawns `goose serve` and speaks **ACP over WebSocket** (`ui/desktop/src/gooseServe.ts`, `ui/desktop/src/acp/*`). Vendor extensions live under `_goose/unstable/*` (sessions, steer, schedules, recipes). The older goosed HTTP+SSE API is gone.
8. **Extensions.** `SKILL.md` skills in `~/.agents/skills`, YAML recipes (with params, response schema and sub_recipes), Claude-Code-format `hooks.json`, and plugins.
9. **Async jobs.** A cron scheduler (`scheduler/full.rs`, `tokio_cron_scheduler`) runs recipes as scheduled sessions. No in-turn job completion was found (UNVERIFIED).

### OpenHands Agent Canvas + software-agent-sdk (MIT)
1. **Loop.** `LocalConversation.run()` loops `agent.step()` (`openhands-sdk/openhands/sdk/conversation/impl/local_conversation.py`). Status is one of IDLE, RUNNING, PAUSED, WAITING_FOR_CONFIRMATION, FINISHED or STUCK, with a `StuckDetector` and a cost budget per run.
2. **Engines (closest to our product)**
   - `AgentBase` has two kinds: `Agent` (LiteLLM) and **`ACPAgent`** (`agent/acp_agent.py`).
   - `settings/acp_providers.py` is a provider catalog for claude-code, codex, gemini-cli, pi and opencode. Each entry has a command, a permission-mode id, `supports_set_session_model`, and a config-home env var (`CLAUDE_CONFIG_DIR`, `CODEX_HOME`) to isolate state.
   - `acp_install_catalog.py` pins npm versions and runs them with `npx pkg@ver`.
   - Spawning uses a process group. Stdout lines that are not JSON-RPC are filtered out.
   - Start sequence: initialize → authenticate → `new_session` or `load_session` (with MCP servers) → set mode → set model.
   - `acp_session_id` and the working directory are stored per conversation for resume.
   - Tool-call progress is **deduplicated**: only one terminal event is persisted per tool call.
   - It **auto-approves** `request_permission`. Avoid that.
3. **Tools**
   - `tool/registry.py` provides `register_tool`, `resolve_tool` (lazy) and `list_tool_catalog`.
   - **Client tools**: the UI registers JSON tools, and the renderer executes them (`src/api/canvas-ui-client-tool.ts`).
   - Confirmation policies: `AlwaysConfirm`, `NeverConfirm` and `ConfirmRisky(threshold)`, driven by an LLM risk analyzer.
4. **Sessions.** Event-sourced, one JSON file per event (`events/event-{idx}-{id}.json`). The log is a **tree**: `leaf_event_id` is HEAD, `navigate_to` moves along it and `fork(from_event_id)` branches from it. The LLM sees a projected `View`.
5. **Context.** Condensers (`context/condenser/`: rolling, `LLMSummarizingCondenser` with max 240 events and keep_first 2, pipeline). A condensation is itself an event, so it can be replayed. Condensers are off for ACP agents, because the external agent owns its own context.
6. **Sub-agents.** Markdown agents in `.agents/agents/*.md`. `TaskManager` runs a child conversation, and its cost rolls up into the parent.
7. **Events**
   - A FastAPI agent-server with a WebSocket at `/events/{id}`. Reconnects replay events since a timestamp; this is moving to `after_seq`.
   - Electron main (`electron/main.mjs`) only boots the servers. The renderer then talks HTTP/WebSocket directly; no agent traffic goes over IPC.
8. **Extensions.** AgentSkills `SKILL.md` files, shown as a catalog with full text loaded on trigger (keyword, task or path triggers). `acp_skills.py` writes skills to files so external CLIs can read them. Also hooks, plugins and a marketplace.
9. **Async jobs.** A `RunSlot` semaphore caps concurrent runs. Automations run as a separate service (repo `OpenHands/automation`; internals UNVERIFIED).

### Cline (Apache-2.0, TS SDK)
The architecture lives in `sdk/ARCHITECTURE.md`, layered shared → llms → agents → core → apps.

1. **Loop**
   - `AgentRuntime` (`sdk/packages/agents/src/agent-runtime.ts`, about 3k lines): prepare turn → stream → `executeToolCalls` → approval → execute.
   - The turn ends when the model calls `submit_and_exit`.
   - Pending user prompts are taken mid-run. Loop detection and a mistake tracker guard against runaway turns.
2. **Engines.** `@cline/llms` is a gateway over the AI SDK. Runtime hosts are local, hub (a detached daemon over WebSocket) or remote. No ACP client was found.
3. **Tools.** Zod definitions with `timeoutMs` and `retryable` (`core/src/extensions/tools/definitions.ts`), and tool sets chosen per model. `ToolPolicy{enabled, autoApprove}`: with no approval callback, calls are denied. For desktop, approval uses request and response files with polling.
4. **Sessions**
   - A SQLite index plus message files (`core/src/services/storage/sqlite-session-store.ts`), with fork ancestry.
   - **Git checkpoints**: snapshots use a private `GIT_INDEX_FILE` per session, so the user's own index is not touched (`core/src/hooks/checkpoint-hooks.ts`).
5. **Context.** Compaction is `agentic` (an LLM summary within a budget) or `basic`, plus recovery when the context overflows.
6. **Sub-agents.** "Teams": `spawn-agent-tool.ts` takes `{systemPrompt, task}` and returns `{text, usage}`. Child sessions are persisted in a team store.
7. **Events.** The VS Code extension uses gRPC-style protobuf messages over `postMessage` (`apps/vscode/proto/cline/*.proto`). The SDK hub uses WebSocket commands and events with request-id correlation and chunked history transfer.
8. **Extensions.** `.clinerules`, workflows, subprocess hooks, plugins, an MCP marketplace, and a single `skills` tool that loads skills on demand.
9. **Async jobs (strongest)**
   - `core/src/hub/server/hub-run-queue.ts`: `run.enqueue` acknowledges at once with `{runId, queuePosition}`.
   - Runs are FIFO per session, with at most 32 pending per session (backpressure).
   - Queued runs survive a restart. A run that was running during a crash is marked `interrupted`.
   - States: queued, running, completed, failed, aborted, interrupted.
   - "Proceed while running" detaches a command to a capped log file. A PID plus a start-token guards against PID reuse.
   - Cron jobs are defined as Markdown files in `.cline/cron/*.md`.

### Aider (Apache-2.0, Python, stale since May 2026)
- **Loop and tools.** `Coder.run → send_message` (`aider/coders/base_coder.py`). There is no tool calling: edits are parsed from text blocks (editblock, udiff, whole). After an edit it runs lint and tests and feeds errors back, up to `max_reflections=3`.
- **Engines.** LiteLLM, plus `ModelSettings` per model with a weak and an editor model.
- **Persistence.** A markdown chat history; git auto-commit after every edit, with `/undo`.
- **Context.** A **repo map**: tree-sitter tags → graph → PageRank personalised to the files in the chat, fitted to a token budget (`repomap.py`).
  - History is summarised in a background thread by the weak model.
  - The summary is applied only if the history has not changed in the meantime (`history.py`).
- **Sub-agents.** Only Architect → editor Coder.
- **No** event protocol, extensions or async jobs.

### Pi (MIT, TS)
1. **Loop**
   - `packages/agent/src/agent-loop.ts` (952 lines). The outer loop handles follow-ups; the inner loop runs while there are tool calls or steering messages.
   - Steering is checked after every turn. Follow-ups are checked when the agent would stop (`agent.ts` `steer()` / `followUp()`, mode `all | one-at-a-time`).
   - On a "length" stop it fails the tool calls rather than running them with truncated arguments.
2. **Engines.** `@earendil-works/pi-ai` provides an `ApiProvider{stream}` registry with about 45 providers and one unified `AssistantMessageEvent` stream. `transform-messages.ts` normalises history when the provider changes. It wraps no CLI.
3. **Tools**
   - `AgentTool{name, parameters: TypeBox, execute(id, params, signal, onUpdate), executionMode}` with `beforeToolCall` and `afterToolCall` hooks.
   - **No permission system by design** (`docs/security.md`); gating is done by extensions.
   - `extensions/tool-search/tool.ts` runs BM25 and declares the matched tools for the *next* model call.
   - MCP is in `@earendil-works/pi-mcp`.
4. **Sessions.** **Append-only JSONL tree** (`coding-agent/src/core/session-manager.ts`, `docs/session-format.md`): `id/parentId`, a leaf pointer, and `branch()` / `branchWithSummary()`. Abandoned branches are summarised (`branch-summarization.ts`).
5. **Context.** Compaction when tokens exceed the window minus reserve (16384). `findCutPoint` keeps about 20k recent tokens. Token counts come from the last usage plus an estimate. Tool output is truncated at source.
6. **Sub-agents.** An example extension spawns separate `pi --mode json` processes (`examples/extensions/subagent/`).
7. **Events**
   - `AgentEvent`: agent/turn/message/tool_execution start, update and end.
   - **RPC mode**: JSONL over stdio (`docs/rpc.md`) with prompt, steer, follow_up, abort, compact, fork and set_model.
   - In-process use goes through `createAgentSession()`.
8. **Extensions.** A large `ExtensionAPI` (`registerTool`, `registerProvider`, `registerCommand`, and events for tool_call and context), `SKILL.md` skills and a package manager.
9. **Async jobs.** `@earendil-works/pi-durable` (experimental):
   - Tasks are durable and checkpointed.
   - A tool can **pause** by returning `{kind:"sleep", signals, until, checkpoint}` (`packages/durable/src/harness/types.ts:268`). It wakes on a signal (for example, a job finished) and then runs again.
   - Tasks form a tree with wait policies.
   - `watchTaskGraph()` provides the data for a task panel.

### mini-swe-agent (MIT, Python)
- **Loop.** `agents/default.py` (190 lines): `step() = execute_actions(query())` until an exit message arrives. Limits on steps, cost and wall time. Control flow uses exceptions.
- **Tools.** Bash only. Each action is its own `subprocess` with no persistent shell (`environments/local.py`). The task ends on a magic first line of output.
- **Permissions.** human, confirm or yolo modes.
- **Persistence.** A linear message list saved as a trajectory JSON after every step.
- **Missing.** No compaction, sub-agents or event protocol.
- **Lesson.** A tiny engine port is enough: query, format, execute, serialize.

### Claude Agent SDK, TS (proprietary licence; only the CHANGELOG and examples are public)
All facts below come from `CHANGELOG.md` and `README.md`. Exact signatures are UNVERIFIED against the `.d.ts`.

- **Loop.** `query()` spawns the bundled CLI. Input can stream as `AsyncIterable<SDKUserMessage>`. Controls: `interrupt`, `setModel`, `setMcpServers`, `getContextUsage` and `rewindFiles`.
  - `startup()` and `prewarm()` warm-start the CLI, which would make new tabs faster.
- **Tools.** `createSdkMcpServer` hosts MCP tools in-process. `canUseTool` decides permissions, alongside the hooks `PreToolUse`, `PermissionRequest`, `Stop` and `SubagentStop`. `permissionMode` is one of default, acceptEdits, plan, bypassPermissions or auto.
- **Sessions.** `resume`, `forkSession`, `resumeSessionAt` and `listSessions`. A pluggable **`SessionStore`** (alpha) has `append / load / listSessions / delete`; examples exist for Postgres, Redis and S3.
- **Context.** Auto-compaction with `autoCompactWindow`.
- **Sub-agents.** `agents` (an `AgentDefinition` per agent), fork sub-agents and background sub-agents.
- **Messages.** The `SDKMessage` union includes `task_started`, `task_progress` and `task_notification`, and `background_tasks_changed`.
- **Long MCP calls.** Can be auto-backgrounded (`CLAUDE_AUTO_BACKGROUND_TASKS=1`).

### Vercel AI SDK (Apache-2.0)
- **Loop**
  - `generateText` / `streamText` run a multi-step loop with `stopWhen` (`isStepCount`, `hasToolCall`) and `prepareStep`. `prepareStep` can swap the model, `activeTools` or messages each step (`packages/ai/src/generate-text/`).
  - `ToolLoopAgent` wraps the same loop (`src/agent/tool-loop-agent.ts`).
  - `steering.ts` injects messages mid-run.
- **Tools**
  - `tool({inputSchema, outputSchema, execute, needsApproval, toModelOutput})`.
  - Approval chunks: `tool-approval-request/response`.
  - `src/tool-search/tool-search.ts` defers tools until searched, and matches become available on the next step.
  - `@ai-sdk/mcp` is the MCP client.
- **Engines.** The `LanguageModelV4` spec covers about 90 providers.
- **Persistence and context.** The core is stateless; you persist `UIMessage[]` yourself. `pruneMessages` and compaction helpers exist, but there is no auto policy.
- **UI stream protocol** (`src/ui-message-stream/ui-message-chunks.ts`):
  - Chunk kinds: `text-*`, `reasoning-*`, `tool-input-*`, `tool-output-*`, `tool-approval-*`, `data-<name>`, `start-step` / `finish-step`, `abort`.
  - The `ChatTransport` interface is pluggable, so a custom Electron-IPC transport is straightforward (no official one; UNVERIFIED).
- **`@ai-sdk/harness` (new, experimental)**
  - `HarnessV1` (`packages/harness/src/v1/harness-v1.ts`): `doStart({resumeFrom|continueFrom}) → session.doPromptTurn`.
  - Adapters: `harness-claude-code`, `harness-codex`, `harness-acp`, `harness-opencode`, `harness-pi`, `harness-cline`, `harness-cursor` and others.
  - Host tools are relayed to the agent over MCP (`harness-acp/src/v1/bridge/host-tool-mcp-server.ts`).
  - Problem for us: `harness-claude-code` runs a bridge **inside a sandbox** (README demo: `@ai-sdk/sandbox-vercel`). History access is ✗ for every adapter (`content/docs/03-ai-sdk-harnesses/05-harness-adapters.mdx`).

### Mastra (Apache-2.0 outside `ee/`)
- **Loop.** `Agent` (`packages/core/src/agent/agent.ts`, about 12k lines) on a loop engine (`core/src/loop/`) that uses AI SDK providers. A model router takes `provider/model` strings and supports fallbacks.
- **Wrappers.** `agent-sdks/`: `@mastra/claude` wraps the Claude Agent SDK, and `@mastra/acp` (`AcpAgent`) runs any ACP agent.
- **Tools.** `createTool` with `suspendSchema` / `resumeSchema`: a tool can `suspend()` and later be resumed with validated data. Also `requireApproval`, and `background` config.
- **Background tasks** (`core/src/background-tasks/manager.ts`)
  - Methods: `enqueue`, `cancel`, `resume`, `listTasks` and `stream()`.
  - Status: pending, running, suspended, completed, failed, cancelled or timed_out. Each task is keyed by tool call, agent and thread.
  - Lifecycle chunks are published over pubsub.
- **Memory.** Threads with `branchThread`, working memory, semantic recall, and **observational memory**: observer and reflector models compress the history in the background.
- **AgentController** (`core/src/agent-controller/`, formerly "Harness")
  - Handles multi-thread sessions, modes, model switching and permissions (`read | edit | execute | mcp` × `allow | ask | deny`).
  - It has a rich event union: `tool_approval_required`, `tool_suspended`, `subagent_*`, `thread_created|changed`, `task_updated`, and others.
- **Electron fit.** A heavy dependency tree (hono, ws, execa, posthog, …). `libsql` is native.

### LangGraph (MIT)
- **Loop.** A Pregel graph runtime (`libs/langgraph-core/src/pregel/`) with `StateGraph`, `Send` and `Command`.
  - `createReactAgent` is deprecated in favour of `langchain`'s `createAgent`.
  - It has no provider layer of its own (it uses `@langchain/core`) and wraps no CLI.
- **Persistence (its strength)**
  - `BaseCheckpointSaver` keyed by thread_id, checkpoint_ns and checkpoint_id.
  - `getStateHistory` gives time travel. Calling `updateState` on a past checkpoint creates a fork.
  - `interrupt()` with `Command({resume})` is durable, so a resume can come days later from a new process.
  - `checkpoint-sqlite` depends on `better-sqlite3`, which needs an Electron rebuild.
- **Streaming.** Modes values, updates, messages, custom, … and `streamEvents`.
- **Fit for us.** It only helps if we own the LLM loop. It is overkill as a job or approval graph.

### ACP, the Agent Client Protocol (Apache-2.0)
- **Transport.** JSON-RPC 2.0 over the agent's stdio. v1 is stable and v2 is in preview.
- **Agent methods.** `initialize`, `session/new|load|resume|list|close`, `session/prompt` and `session/cancel`. Fork and archive are unstable.
- **Client methods.** `session/request_permission` with option kinds allow_once, allow_always, reject_once and reject_always. Also `fs/*`, `terminal/*` and `elicitation/*`.
- **`session/update` kinds.** agent_message_chunk, agent_thought_chunk, tool_call, tool_call_update (status pending, in_progress, completed or failed), plan, usage_update, compaction_update, subagent_update, available_commands_update, …
- **The client can provide its own tools.**
  - `session/new|load|resume` take `mcpServers[]`. Every agent must support stdio; http and sse depend on `mcpCapabilities`.
  - `claude-agent-acp` declares `http: true, sse: true` (`src/v1/acp-agent.ts:2054`), so our existing HTTP MCP bridge fits as-is.
  - The **MCP-over-ACP** RFD (`docs/rfds/mcp-over-acp.mdx`, draft) adds `"type":"acp"` servers that run over the same connection, with no extra process or port.
- **`claude-agent-acp` mapping** (`src/sdk-to-acp.ts`, `src/v1/acp-agent.ts`)
  - SDK text → `agent_message_chunk`; tool_use → `tool_call`; tool_result → `tool_call_update`; TodoWrite → `plan`.
  - `canUseTool` → `requestPermission`.
  - `session/load` → `resume` with the transcript replayed.
- **Agents with ACP** (`docs/get-started/agents.mdx`): Claude (adapter), Codex (adapter), Gemini CLI (`--acp`), Copilot CLI, OpenCode, Goose, Pi, Cline, Cursor, Qwen, Kimi, OpenHands and others. A community `acp-llm-adapter` covers DeepSeek-style raw APIs (UNVERIFIED quality).

## 3. Comparison table

| | Loop owner | Engine swap | Tool def / perms | Persistence / branching | Compaction | Sub-agents | UI protocol | Extensions | Long jobs |
|---|---|---|---|---|---|---|---|---|---|
| opencode | Own runner + durable inbox | Own `@opencode/ai`; Claude via Agent SDK provider + in-process MCP | Effect Schema; allow/ask/deny globs | SQLite event-sourced; fork session | Auto + background precompute | Background child session → `<background-result>` | HTTP+SSE, OpenAPI | Plugins, hooks, skills | **Job service + wake-on-result** |
| Codex | Op queue → turn loop | Responses API only; is wrapped, never wraps | Dynamic client tools (`item/tool/call`, `defer_loading`); OS sandbox | JSONL rollout + `ThreadStore`; fork | Auto, handoff summary | spawn/send/wait agent | **JSON-RPC app-server: thread/turn/item** | AGENTS.md, skills, hooks, plugins | PTYs, model polls |
| Goose | Operation pipeline | Provider trait; **CLI and ACP wrappers** | MCP extensions; `enable_tools` deferral; modes + LLM judge | SQLite; copy session | 80%, tool-pair compaction, visible/agent flags | `delegate` with any provider | **ACP over WebSocket** | Skills, recipes, hooks | Cron recipes |
| OpenHands | `run()` + status machine | **ACPAgent + pinned adapter catalog** | Registry + client tools; risk confirm | Event files, **tree with HEAD** | Condenser events | TaskManager child | FastAPI WebSocket, seq replay | Skills with triggers, plugins | Run semaphore, automations service |
| Cline | AgentRuntime | AI SDK gateway; local/hub/remote host | Zod; autoApprove policy | SQLite index + files; git checkpoints | Agentic / basic | Teams | protobuf over postMessage; hub WebSocket | Rules, workflows, hooks, skills tool | **Durable run queue**, detach-to-log, cron |
| Aider | REPL turn | LiteLLM | None (text edits) | MD log + git | Background summary | Architect/editor | None | None | None |
| Pi | Small loop + steer/followUp | `pi-ai` provider registry | TypeBox; no perms (by design) | **JSONL tree** | Reserve + cut point | Process per sub-agent | JSONL RPC over stdio | Big extension API | **pi-durable pausing tools** |
| mini-swe | 190-line loop | Model protocol | Bash only | Trajectory JSON | None | None | None | YAML/Jinja | None |
| Claude Agent SDK | CLI | Claude only | `canUseTool`, hooks, SDK MCP | Session files + `SessionStore`; fork | Auto | `agents`, fork, background | `SDKMessage` stream | Skills, plugins, hooks | Background tasks |
| AI SDK | Library loop | `LanguageModelV4`; **HarnessV1 adapters** | `tool()`, `needsApproval`, toolSearch | You store messages | Helpers only | Agent in a tool | **UIMessage chunk stream** | Middleware | Workflow (serverless) |
| Mastra | Agent loop | Model router, ACP/Claude wrappers | createTool, suspend/resume, approval | Storage adapters, branchThread | Observational memory | `agents`, network | Chunks + AI SDK compatible | Processors | **BackgroundTaskManager** |
| LangGraph | Graph you write | via langchain | interrupt() | **Checkpoints, time travel** | DIY | Subgraphs | Stream modes | n/a | Durable interrupts |
| ACP | Agent's | **This is the swap layer** | Agent's + client `mcpServers` | load/resume/list (fork unstable) | Agent's | `subagent_update` | `session/update` | `_meta`, vendor methods | Not specified |

## 4. What converges (table stakes)

1. **A loop with explicit step limits and steering.** Every serious harness has a step or turn cap, a cancel token, and a **pending-input queue drained at step boundaries**: Codex `pending_input`, Pi `steer` / `followUp`, opencode inbox, Goose `Steer`, Cline pending prompts, AI SDK `steering.ts`. Queued messages are separate from steering messages.
2. **Thread → turn → item events with a start/delta/end lifecycle.** Codex items, ACP `tool_call` / `tool_call_update`, AI SDK `tool-input-*` / `tool-output-*`, Pi `tool_execution_*` and opencode `session.tool.*` all use it. Tool calls are first-class UI items with a status.
3. **Append-only persistence with a fork primitive.** Codex JSONL, Pi JSONL tree, OpenHands event files, opencode SQLite events, Goose SQLite. All can fork and none rewrite history in place. Compaction is stored as an *entry*, not as an overwrite.
4. **Auto-compaction at a threshold, written as a handoff checkpoint summary.** Thresholds vary: window minus reserve, or 80%. Tool outputs are capped at the source, with the full text spilled to a file plus a path (opencode, Goose, Codex).
5. **Tools as MCP, or as an MCP-compatible schema, plus a separate permission layer.** The layer is allow/ask/deny rules, an approval request event and an "always allow" store. Even harnesses with no permissions (Pi, mini-swe) have a hook to add them.
6. **On-demand tool loading is now normal**: Codex `defer_loading` + `tool_search`, Goose `enable_tools`, Pi `tool_search`, AI SDK `toolSearch`, opencode CodeMode. *Matches become available on the next step*, which is the same "load now, native next turn" rule as our spec.
7. **`SKILL.md` progressive-disclosure skills and Claude-Code-style hooks** (PreToolUse, PostToolUse, Stop, SessionStart) are a de facto standard across Codex, Goose, opencode, OpenHands, Pi and Cline.
8. **Engine swapping has converged on ACP** for CLI agents (Goose, OpenHands, Mastra, AI SDK `harness-acp`, Zed). It has converged on an AI-SDK-like `LanguageModel` spec for raw APIs (opencode, Cline, Mastra).
9. **The client passes its own tools to a wrapped CLI as an MCP server**: opencode (`tools: []` + an in-process MCP server with `alwaysLoad`), Goose (`--mcp-config --strict-mcp-config`), ACP `mcpServers`. That is exactly our existing bridge.

## 5. Where they disagree

- **Who owns the loop.** opencode, Pi, Cline and Mastra own it and treat Claude as one more model. Goose and OpenHands ACP mode let the external CLI own the loop, context and compaction, and turn off their own condenser (`supports_condenser=False`). **For us:** the engine owns the loop (spec 046), so we must *not* build compaction, and we take session state from the engine.
- **Storage.** JSONL files (Codex, Pi), file per event (OpenHands), SQLite (opencode, Goose, Cline index). A JSONL tree is simpler; SQLite lists, searches and queues better.
- **Branching.** A real tree with HEAD (Pi, OpenHands) or a fork into a new session (Codex, opencode, Goose, Claude SDK, ACP-unstable).
- **Permissions.** None by design (Pi), rule globs (opencode), OS sandbox (Codex), an LLM judge (Goose, Codex guardian, OpenHands), auto-approve (OpenHands ACP, a weakness).
- **Long jobs.** The model polls (Codex PTYs, Goose); **the harness pushes a completion that wakes the session** (opencode `<background-result>`, Pi-durable signals, Claude SDK `task_notification`); or a separate durable queue (Cline hub, Mastra BackgroundTaskManager).
- **Wire to the UI.** JSON-RPC (Codex, ACP), SSE + OpenAPI (opencode), WebSocket events (OpenHands, Cline hub), protobuf (Cline VS Code), UIMessage chunks (AI SDK).
- **Sub-agents.** Blocking tool call (Cline, AI SDK), background child session (opencode), separate process (Pi), engine-native (Claude SDK, ACP `subagent_update`).

## 6. Copy vs avoid for Motionwright

**Copy**

1. **Make the `Engine` port ACP-shaped.** Adopt ACP's concepts for the spec 046 port:
   - Calls: `newSession / loadSession / prompt / cancel`.
   - Events: a `session/update` stream normalised into our own `EngineEvent` (Zod).
   - Permissions: a `requestPermission` callback.
   - Tools: `mcpServers` passed in at session start.

   That gives a cheap second adapter: `AcpEngine` covers Gemini CLI, Codex (`codex-acp`), OpenCode, Copilot and Pi with one implementation. Keep our existing Claude CLI adapter as the first implementation. (Source: Goose `acp/provider.rs`, OpenHands `acp_agent.py`.)
2. **OpenHands' engine catalog.** For each engine: command, pinned version, permission-mode id, `supportsSetModel`, and a config-home env var (`CLAUDE_CONFIG_DIR`, `CODEX_HOME`) so user CLIs are isolated. Store `engineSessionId` and cwd on the `Session`. Spawn in a process group and drop stdout lines that are not JSON.
3. **opencode's Claude-as-provider recipe**, which matches ADR 0011: no built-in tools, `allowedTools: mcp__motionwright__*`, core tools marked `alwaysLoad`, and `settingSources: []` so user settings and hooks do not leak in.
4. **Codex item lifecycle for our UI events.** Use `turn.started|completed` and `item.started|delta|completed`, where an item is a message, tool call, job or approval. Use server→client requests for approvals. Generate TS types from Zod. Replay on reconnect by `seq` (OpenHands `after_seq`, opencode bus `seq`), so tabs can reattach to a running session.
5. **Global job queue: Cline run-queue semantics plus opencode wake-on-result.**
   - The tool returns `{jobId, queuePosition}` at once.
   - Jobs are durable across restarts; a job that was running during a crash becomes `interrupted`.
   - There is a per-session backpressure cap.
   - On completion, a synthetic `<job-result id=…>` user message resumes the agent turn. This is exactly spec 046's "on completion an event resumes the agent turn".
   - Use Mastra's status set (pending, running, suspended, completed, failed, cancelled, timed_out) and a `cancel_job` tool.
6. **Steering vs queue.** Pi's two queues: messages typed while a turn runs are queued as a follow-up by default, with steer as an explicit action. Codex `turn/steer` checks `expected_turn_id` to avoid races.
7. **Visibility flags on log entries** (Goose `user_visible` / `agent_visible`), so notices and job cards can show in chat without being sent to the model.
8. **Spill big tool output to a file and return a path plus a summary** (opencode, Goose 200k). Renders and transcripts must never go inline.
9. **One terminal event persisted per tool call** (OpenHands dedup), so `chat.ndjson` stays O(n).

**Avoid**

- Building our own loop, compaction or provider layer while Claude CLI owns them. That is wasted work, and opencode's 19k-line session module shows the cost.
- Auto-approving `request_permission` (OpenHands). Spec 046 says "full access by default", but route it through our `risk` field so approvals can be switched on later.
- Effect v4 or Mastra-sized frameworks inside Electron main. Native modules (`libsql`, `better-sqlite3`) mean rebuild pain; prefer `node:sqlite` or the JSONL files we already planned.
- `@ai-sdk/harness-claude-code`: it runs inside a sandbox, has no history access, and is experimental.
- LangGraph: it only helps if we own the loop.
- Model polling for jobs (Codex, Goose). It wastes turns on 10-minute renders.

## 7. Candidate libraries (depend instead of build)

| Need | Candidate | Licence | Verdict |
|---|---|---|---|
| Engine port for non-Claude CLIs | `@agentclientprotocol/sdk` 2.14.0 (+ `codex-acp`, `gemini --acp`) | Apache-2.0 | **Adopt** for the second engine. Pure TS, works in Electron main (example client spawns via `child_process`) |
| Claude via ACP (optional, instead of our own `claude -p` adapter) | `@agentclientprotocol/claude-agent-acp` 0.117.0 | Apache-2.0 (depends on the proprietary Agent SDK) | **Evaluate.** It gives one code path for all engines, but adds a second dependency on Claude CLI internals |
| Claude engine directly | `@anthropic-ai/claude-agent-sdk` 0.3.341 | Anthropic Commercial ToS | Optional. Brings `canUseTool`, `SessionStore`, warm start and in-process MCP. Allowed as a dependency; needs an owner licence check under ADR 0005 |
| Main→renderer stream shape | `ai` UIMessage chunk protocol + custom IPC `ChatTransport` | Apache-2.0 | Consider for the *renderer* (`useChat`). Otherwise copy the item model in Zod |
| Raw-API engines (DeepSeek, etc.) | `@earendil-works/pi-agent-core` + `pi-ai` (about 2.5k lines, plain TS) or `ai` `ToolLoopAgent` | MIT / Apache-2.0 | **Pick one when the DeepSeek adapter is built.** Pi is smaller and has steering built in |
| Durable pausing tools / task graph | `@earendil-works/pi-durable` | MIT | Watch. Experimental; ideas for the job queue |
| Codex | `@openai/codex-sdk` 0.175.0 (exec JSONL) or the app-server | Apache-2.0 | Prefer `codex-acp` for uniformity |
| Tool search index | MiniSearch | MIT | Already chosen (see the tool-context doc) |

## 8. Unverified

- opencode `@opencode/core` running inside Electron main (only the npm publication was checked).
- Codex: no push-based background completion.
- Goose: no in-turn job queue.
- Exact Claude Agent SDK signatures (no source; read from the CHANGELOG).
- No official Electron-IPC `ChatTransport` for the AI SDK.
- Quality of `acp-llm-adapter` for DeepSeek.
- Internals of the OpenHands automation scheduler (separate repo).
- Whether MCP-over-ACP is supported by agents other than `claude-agent-acp` (it is a draft RFD).
- The `codex-acp` and `gemini --acp` support levels for `session/load` and `mcpCapabilities.http`; check `agentCapabilities` at runtime.
