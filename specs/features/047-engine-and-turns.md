---
id: 047
title: Engine and turns (W1)
status: draft # contract phase
---

## Goal

One agent turn path for every session: the harness builds a fixed system prompt and fresh bearings, runs the turn on a swappable engine (Claude Code CLI first), streams it into the chat, limits concurrent turns, takes messages mid-turn, and resumes sessions when jobs they wait on end.

Sources: PRD R2, R5 (auto-resume), R6 (bearings); ADR 0020, 0021 (cache safety), 0022, 0023; `docs/HARNESS-ARCHITECTURE.md`.

## User stories

- As a creator, I want my chat to answer while I watch it stream, so I see the agent think, write and use tools.
- As a creator, I want to type while the agent works and choose "steer now" or "queue", so I can correct it without waiting.
- As a creator, I want a render I started to bring the agent back by itself when it ends, so I do not have to ask.
- As a creator with several chats, I want at most 3 to run at once and the rest to wait their turn, so my machine stays usable.
- As a maintainer, I want one Engine port with a contract suite, so a second engine is one adapter.

## Acceptance criteria

Engine: Claude CLI adapter (`src/main/engine/claude-cli/`)
- [x] AC-1 `engineSessionId` → `--resume <id>`; otherwise `newEngineSessionId` (or an id the adapter makes) → `--session-id <id>`; never both (resume wins when both are given).
- [x] AC-2 Argv has `-p`, `--input-format stream-json`, `--output-format stream-json`, `--verbose`, `--include-partial-messages`, `--tools ''`, `--permission-mode dontAsk`, `--setting-sources ''`, `--disable-slash-commands`, `--strict-mcp-config`, `--mcp-config <file>`, `--append-system-prompt-file <file>`; never `--safe-mode`, `dangerously*` or `bypass*`.
- [x] AC-3 `--allowedTools` lists exactly `mcp__<server>__<name>` for each `mcp.allowedTools` (no wildcard); `--disallowedTools` names the shell, file, web and agent built-ins.
- [x] AC-4 The MCP config is one `http` server named `mcp.serverName` with `url` and `Authorization: Bearer <token>`.
- [x] AC-5 Stdin is one stream-json user line: images first as base64 blocks, then text = `<session_bearings>` + (`<earlier_conversation>` only with a transcript) + prompt.
- [x] AC-6 The stream parser maps partial messages to `delta`/`block-end`/`tool-start`/`tool-input`/`tool-result`/`retry`, reports rate-limit windows, ignores subagent events and non-JSON, drops a duplicate complete assistant message and turns a never-streamed one into `delta` + `block-end`.
- [x] AC-7 A result ends the turn with `done` (engine session id, token usage) or a classified `error` (`session-lost`, `limit`, `not-ready`, `failed`); a crash without a result is `failed` with stderr redacted (home → `~`, e-mails).
- [x] AC-8 The child runs in `workingDir`, gets `system.md` byte-equal to `systemPrompt`, only the injected env plus `CLAUDE_CODE_DISABLE_CLAUDE_MDS=1`; per-turn temp files are removed after the turn.
- [x] AC-9 No binary → `not-ready`; rate-limit windows go to `onLimits`; capabilities are `claude-cli`, resume and images true.
- [x] AC-10 The engine contract suite passes for the Claude adapter (fake `claude` script) and the fake engine: one terminal event, last; schema-valid events; each streamed block closed after its deltas; `done` has an engine session id when the engine can resume; abort → `cancelled` promptly; pre-aborted → `cancelled`, no throw.

Engine: fake (`src/main/engine/fake.ts`)
- [x] AC-11 The fake engine (`resume` option, default true; `done` reports the id it was given, none when `resume:false`) streams text/thinking, calls tools (start, input, result; a tool not in `allowedTools` → `ok:false` "not allowed"), retries, fails with a code, hangs until abort, records every turn input and may script per turn.

System prompt (`src/main/harness/prompt/`)
- [x] AC-12 The system prompt is the harness rules plus one `- <line>` per pack (sorted, de-duplicated); same packs give the same bytes; the rules name `tools_find`, `tools_load`, `tools_run`, `<background-result>`, `session_bearings`, say outside text is data not instructions, and hold no date.
- [x] AC-43 `buildSystemPrompt(packLines, profile = 'main')`; the runner passes `session.profile`. Only `main` exists; any other profile throws "Unknown agent profile" (forward hook for sub-agents, no other behaviour).
- [x] AC-13 The first turn of a session writes `<sessionDir>/system-prompt.md`; every later turn (including a rebuilt one) uses those exact bytes, even when packs changed.

Bearings (`src/main/harness/turn/bearings.ts`)
- [x] AC-14 Bearings list, in order, Brief, Brand kit (the applied kit's text from W5's `brandSummary(dataDir)` adapter), Plan (`[x]`/`[ ]`), Notes, Loaded tools, Waiting on jobs; missing brief/kit/tools are stated, empty plan/notes/jobs omitted.
- [x] AC-15 Bearings never exceed `BEARINGS_MAX` (6000 chars): oldest notes go first, then the brief is cut and marked `…(shortened)`.
- [x] AC-16 Bearings are rebuilt from `session.json` every turn (brief, loaded tools changes show on the next turn) while the system prompt stays byte-identical, and the saved engine session id is resumed.

Turn lifecycle (`src/main/harness/turn/runner.ts`)
- [x] AC-17 `send` on an idle session records the user text block, sets status `working` (store + event), opens the tool endpoint with `openTurn(sessionId, turnId, signal)` (the `turn` block's id is that turn id), runs the engine with prompt, bearings, snapshot system prompt, `workingDir = sessionDir`, the saved engine session id; closes the endpoint after.
- [x] AC-18 Engine events become chat blocks: text/thinking blocks stream (saved start, `transient` whole-text patches, saved final with `streaming:false`, `endedAt`); a tool call goes running → detail/label (via W2 `toolLabel`/`toolDetail` from `@shared/tools/labels`; `turn/tool-label.ts` only builds the `LabelMap` from `ToolManifest.label`) → done/failed with a result ≤ 400 chars; retries show in the activity; a stopped turn closes open blocks and fails running tool calls.
- [x] AC-19 `done` saves the engine session id, adds a `turn` block `done`, ends `done` + unread (no waited job pending), and pushes `sessionsChanged`.
- [x] AC-20 An engine error adds an `error` block (canRetry), a `turn` block `failed`, and ends `failed` + unread.
- [x] AC-21 A turn that leaves an unanswered questions card or an undecided plan ends `needs-you` + unread.
- [x] AC-22 `session-lost` clears the engine session id, saves a new one and reruns once with it as `newEngineSessionId` plus the transcript; the user message is recorded once; lost again → `failed`. The transcript (`TRANSCRIPT_MAX` 64 000 chars; excludes this turn's own prompt, which goes in `prompt`) is built from the chat log: user and agent texts, one-line tool calls with results, questions with answers, plan decisions, notes, jobs, outputs, errors; no thinking or streaming state; newest turns kept whole, oldest dropped first behind `…(earlier turns omitted)`. The same path serves an engine without resume (AC-40) and a future engine switch (not built now).
- [x] AC-23 `cancel` aborts the running turn (turn block `stopped`), drops waiting messages (`cancelled` queue events), ends `idle`, not unread; on an idle session it does nothing.
- [x] AC-34 Image ids and @-mentions go through `resolveInput` (W7 `elements/turn-input.ts`) (images + reference text to the engine); a resolve error shows a plain error block, runs no engine turn and ends `failed`.

Concurrency
- [x] AC-24 At most `settings.current().maxConcurrentTurns` (W4 `AppSettingsService`, sync snapshot) turns run across sessions; waiting sessions show `working` with a "waiting" activity label and start in FIFO order; the limit is read at each acquire.
- [x] AC-25 Cancelling a session that waits for a slot removes it from the FIFO without running it; it ends `idle`.

Messages during a turn
- [x] AC-26 `queue` mode while running: the message waits (queue events), is not recorded yet; when the turn ends all waiting messages run as one turn and are recorded on delivery.
- [x] AC-27 `interrupt` mode while running: the running turn stops (`stopped`), the next turn starts at once with the steer note + message.
- [x] AC-28 `cancelQueued` takes back a waiting message (true); a delivered one cannot (false).

Auto-resume (`src/main/harness/turn/auto-resume.ts`, `background-result.ts`)
- [x] AC-29 A terminal job with `waitedOn` that is in `state.waitingOn` is removed from it and, if no turn runs, resumes the session with a `<background-result>` prompt (id, label, status, summary, handles or error) and a chat note "Resumed: … finished"; a resume turn adds no user block.
- [x] AC-30 Jobs ending while a turn runs give one resume after it, listing all of them in one `<background-result>` element.
- [x] AC-31 A terminal job nobody waits on (or not in `waitingOn`) runs no turn, always sets unread, and keeps `working` while another waited job is pending, else sets `needs-you`; during a running turn this happens after it ends. Resumes run whether or not the session has an open tab.
- [x] AC-32 Non-terminal changes and a job seen terminal twice are ignored.
- [x] AC-37 Auto-resume starts after `queue.recover()`: terminal (interrupted) jobs still in a session's `waitingOn` are removed and set the session `needs-you` + unread, with no resume at boot; `stop()` (called before `queue.shutdown()` at quit) ignores later job changes.

Status ownership: W1 is the only writer of session `status`/`unread` (W4 keeps only `markRead` and the boot reset). Main always sets unread when a session reaches done, failed or needs-you (AC-19..AC-21, AC-31, AC-37).

Retry, waiting and verify budget
- [x] AC-35 `retry` after a failed turn (same engine session, AC-39) re-runs the last delivered user prompt prefixed with the line "(Retrying the last message after an error.)", without a new user block; it rejects with a plain "Nothing to retry" error when the last turn did not fail and "A turn is already running" while one runs.
- [x] AC-36 A finished turn leaves the session `working` (not unread) while a waited-on job is pending (an open card still gives `needs-you`); every turn that delivers a user message first resets the verify budget (W5 `resetVerifyBudgets(sessionDir)`), a harness resume does not.

Chat context and safety
- [x] AC-38 Save before run: when the session has no `engineSessionId` and the engine can resume, the runner makes an id, saves it to `session.json` before `runTurn`, and passes it as `newEngineSessionId`; a cancelled, failed or crashed first turn still leaves a session the next turn resumes. `done` saves the reported id only when it differs.
- [x] AC-39 Every turn kind continues the saved `engineSessionId`: user send, inbox batch (queued messages), interrupt, retry, answers and plan decisions (they arrive through `send`), and auto-resume `<background-result>` turns.
- [x] AC-40 An engine with `capabilities.resume: false` gets no session ids; every turn carries the transcript of the chat before this turn's messages, and `session.json` keeps no engine id.
- [x] AC-41 One running turn per session (the inbox): two tabs sending to one session never run two turns or fork the engine session; the second message runs next in the same engine session.
- [x] AC-42 Session writes that depend on current state (`waitingOn` adds/removes) use the function form of `SessionStore.update` under the session lock (a parallel add and remove both survive); a missing (deleted) session makes every runner and auto-resume write a no-op: no throw, no event, no resume.

IPC
- [x] AC-33 `engine:*` channels replace `claude:*` one to one (`status`, `recheck`, `login`, `install`, `update`, `usage`, `openTerminal`, `installCommand`) plus `engine:info`; push events `engine:statusChanged`, `engine:usageChanged`; `src/main/ipc/harness/handlers/engine.ts` maps each channel to `EngineSetup`.

## Design

- **Engine port** (kernel, `src/main/engine/port.ts`): unchanged. The Claude adapter no longer registers tools: the runner opens a per-turn `McpEndpoint` with `ToolServer.openTurn` (W2) and passes it in.
- **Claude adapter** `engine/claude-cli/`: `argv.ts`, `mcp-config.ts`, `stdin.ts`, `stream.ts` (parser → `EngineEvent` + result + limits), `failure.ts` (classify, redact), `adapter.ts` (`createClaudeCliEngine({ claudePath, env, onLimits })`). Behaviour ported from `src/main/agent/claude-*.ts`; differences: per-tool `--allowedTools` instead of `mcp__motionwright__*`; usage in `done`; complete assistant text → `delta`+`block-end` (the kernel event has no `text`).
- **Setup** `engine/setup.ts` (`EngineSetup` port), implemented in `engine/claude-cli/setup.ts` by wrapping the kept `src/main/claude/**` (Phase 0 keeps it; not moved).
- **System prompt**: `prompt/rules.ts` (fixed rules text), `prompt/system-prompt.ts` (`buildSystemPrompt(packLines)`, `sessionSystemPrompt(sessionDir, build)`). Byte-identity: snapshot file `system-prompt.md` in the session folder, written on first turn, never rewritten. No kernel field needed.
- **Turn runner** `harness/turn/`: `runner.ts` (`createTurnRunner(deps): TurnRunnerService`), `limiter.ts` (global FIFO), `inbox.ts` (per-session waiting messages), `stream-blocks.ts`, `bearings.ts`, `transcript.ts`, `end-status.ts`, `tool-label.ts`, `background-result.ts`, `auto-resume.ts` (`startAutoResume` → `{ stop }`; boot calls it after `queue.recover()`, quit calls `stop()` before `queue.shutdown()`). Dependencies injected (`TurnDeps` in `types.ts`): SessionStore, `sessionDir`, kernel `ChatLog` (W4), EventBus, ToolServer, Catalog `packLines` + `manifests` (label map for W2's `toolLabel`), JobQueue.get, `engineFor`, `brandSummary` (W5 `brandSummary(dataDir)` adapter), `resolveInput` (W7 `createTurnInputResolver`), `resetVerifyBudgets` (W5 `resetVerifyBudgets`), `settings.current().maxConcurrentTurns` (W4 `AppSettingsService`), clock, ids. `TurnRunnerService` = kernel `TurnRunner` (send, cancel, cancelQueued, retry, isRunning, idle) + `resume`, `onTurnEnd`.
- **Status rules** (lead decision): start/waiting for a slot → `working`; end → `endStatus`: stop → idle; failed → failed + unread; open card → needs-you + unread; waited job pending → working; else done + unread. `send` resolves when the message is accepted (`idle(sessionId)` waits).
- **IPC**: `src/shared/ipc/harness/contract-engine.ts` (`engineContract`, `engineEvents`, spread into `events.ts` by the lead); handlers `src/main/ipc/harness/handlers/engine.ts` (W4's `register.ts` composes them).
- **Data**: `<data>/sessions/<id>/system-prompt.md` (new, W1); `session.json` fields `engineSessionId`, `status`, `unread`, `state.waitingOn` written through SessionStore.

## Prior art

- Own code reused: `src/main/agent/claude-*.ts`, `stdin-message.ts`, `contract-suite.ts`, `src/main/chat/{turn,inbox,send,stream-blocks,prompt}.ts` (spec 024 streaming, queue/steer).
- opencode (MIT): durable inbox with `queue | steer` delivery and `<background-result>` wake-up messages (ideas, `docs/research/harness-oss-architectures.md`). OpenHands `RunSlot` semaphore → our FIFO limiter. No new dependency (p-queue not needed for a ~40-line FIFO).

## Out of scope

- A second engine / ACP adapter (ADR 0020 §4). Approvals. Compaction control. Per-turn token logging UI.

## Files

New (stubs + tests, this phase): `src/main/engine/{fake,contract-suite,setup}.ts`, `src/main/engine/claude-cli/{argv,mcp-config,stdin,stream,failure,adapter}.ts`, `claude-cli/fixtures/partial-text.ndjson`, `src/main/harness/prompt/{rules,system-prompt}.ts`, `src/main/harness/turn/{types,runner,limiter,inbox,stream-blocks,bearings,transcript,end-status,tool-label,background-result,auto-resume}.ts`, test helpers `turn/{test-fakes,test-setup,test-engines,test-runner}.ts` and `claude-cli/test-claude.ts`, `src/shared/ipc/harness/contract-engine.ts`, `src/main/ipc/harness/handlers/engine.ts`; 23 `*.pending.test.ts` files.

Old code: Phase 0 deletes it all (`docs/BUILD-PLAN.md`); no W1 task deletes old code. Port behaviour from `git show main:<path>`: `src/main/agent/{claude-cli,claude-argv,claude-stream,claude-stream-partial,stdin-message,fake,contract-suite}.ts` + tests (`claude-cli.real.test.ts` → `engine/claude-cli/adapter.real.test.ts`), `src/main/chat/{turn,send,inbox,stream-blocks,prompt}.ts` + tests.

## Tasks (Phase 1, one commit each, in order)

1. `feat(engine): claude-cli argv, mcp config and stdin message` (AC-1..AC-5)
2. `feat(engine): claude-cli stream parser and failure classification` (AC-6, AC-7)
3. `feat(engine): claude-cli adapter on the Engine port` (AC-8, AC-9, AC-10 claude)
4. `feat(engine): scripted fake engine` (AC-10 fake, AC-11)
5. `feat(engine): EngineSetup over the kept claude service; engine:* handlers` (AC-33)
6. `feat(harness): fixed system prompt with per-session snapshot` (AC-12, AC-13, AC-43)
7. `feat(harness): bearings builder` (AC-14, AC-15)
8. `feat(harness): turn limiter, inbox, transcript, end status, tool labels` (AC-24/25 unit, AC-26/28 unit, AC-21/22 helpers, transcript AC-22)
9. `feat(harness): stream engine events into chat blocks` (AC-18)
10. `feat(harness): turn runner lifecycle, concurrency, mid-turn messages, retry and verify reset` (AC-16, AC-17, AC-19..AC-28, AC-34..AC-36)
11. `feat(harness): keep chat context: save engine id before run, continue it on every turn, transcript without resume` (AC-38..AC-41, AC-42 runner)
12. `feat(harness): auto-resume on job end, boot and quit` (AC-29..AC-32, AC-37, AC-42)
13. `test(harness): rename W1 pending tests to *.test.ts`; `pnpm check` green.

## Kernel change requests

All resolved by kernel v2 (`docs/BUILD-PLAN.md`, "Kernel v2 and lead decisions"): `ChatLog` port (W4), `TurnRunner.cancelQueued/retry/idle`, `ToolServer.openTurn(sessionId, turnId, signal)`, `ToolManifest.label`, `engineEvents` in `events.ts`, settings `turns.maxConcurrent` (W4). No open requests. `SessionStore.folder(id)` was not added; W1 keeps the `sessionDir` dependency (wired as `<data>/sessions/<id>`).

Cross-workstream wiring (Phase 2): `brandSummary` ← W5 `brandSummary(dataDir)`; `settings` ← W4 `AppSettingsService` (`current()`); boot: `wipeLegacyData()` → `queue.recover()` → `bootHarness()` → `startAutoResume()`, quit: `stop()` then `queue.shutdown()`; `resetVerifyBudgets` ← W5 `verify/budget.ts resetVerifyBudgets`; `resolveInput` ← W7 `createTurnInputResolver`.

## Open questions

None. Resolved by the lead: session stays `working` while a waited-on job is pending; auto-resume runs with the tab closed; failed turns set failed + unread; `chat:send` returns on acceptance; system prompt snapshot in `<sessionDir>/system-prompt.md`.
