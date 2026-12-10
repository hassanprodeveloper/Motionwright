---
id: 050
title: Sessions, tabs, shell and chat UI (W4)
status: draft
---

## Goal

Every chat is a session: a sidebar lists them newest first with one status set, open sessions are tabs (max 8) that survive restart, Home starts a new chat, and the chat view shows every harness block, steers or queues messages, and never loses an event (PRD R1, R2, R9; ADR 0020, 0023).

## User stories

- As a creator, I want to type what I want on Home and land in a new chat that starts working, so I never pick a flow.
- As a creator, I want to see at a glance which chats work, need me, finished or failed, so I can switch to the one that needs me.
- As a creator, I want my open tabs back after a restart, and a clear choice when I open a 9th.
- As a creator, I want to answer questions, approve plans and outputs, and send a follow-up while the agent works.

## Acceptance criteria

Main (`src/main/sessions`, `boot`, `harness/events.ts`, `ipc/harness`):

- [ ] AC-1 `sessions:list` returns every session as a SessionSummary, newest activity (`updatedAt`) first.
- [ ] AC-2 `sessions:create {}` makes an idle "New chat", opens it as the active tab, pushes `sessions:changed`, starts no turn.
- [ ] AC-3 With a `text` first message the title comes from it (first line, spaces collapsed, ≤ 60 chars at a word boundary + "…") and the message goes to `TurnRunner.send(id, {text, imageIds, mentions}, 'queue')`. A full tab strip still creates the session and returns `tab-limit`.
- [ ] AC-4 A non-text first message is refused; nothing is created.
- [ ] AC-5 `sessions:rename` trims, validates 1..80, bumps `updatedAt`, pushes `sessions:changed`; unknown id → "This session does not exist."
- [ ] AC-6 `sessions:delete` on a running session cancels the turn (then waits for `TurnRunner.idle`) and the session's unfinished jobs, closes its tab, moves `<data>/sessions/<id>` to W7's `Trash` (`kind: 'session'`), pushes `sessions:changed`.
- [ ] AC-7 `sessions:markRead` clears `unread` and pushes `sessions:changed`; no write when already read.
- [ ] AC-8 `SessionService.report(id, trigger)` saves the next status, pushes a `status` session event and `sessions:changed`; done/failed/needs-you set `unread` unless the session is the active tab; a status change never clears `unread`. A turn that ends while a waited-on job is pending stays `working`; failed turns become `failed` + unread.
- [ ] AC-9 `nextStatus`: turn-started → working; turn-ended → needs-you (needs user) / working (waits on jobs) / done; turn-failed → failed; turn-stopped → idle; unwatched job ended → needs-you; boot → working becomes idle.
- [ ] AC-10 Opening a tab appends and activates it; an open tab is only activated.
- [ ] AC-11 Opening a 9th tab returns `{kind:'tab-limit', tabs (unchanged), requested}`; with `closeId` that tab closes and the new one opens active in one write.
- [ ] AC-12 Closing the active tab activates the right neighbour, else the left, else null.
- [ ] AC-13 `sessions:reorderTabs` accepts only a permutation of the open tabs.
- [ ] AC-14 `sessions:activateTab` activates an open tab and marks its session read; a tab that is not open is refused.
- [ ] AC-15 Tabs are saved in `<data>/ui/tabs.json` and read back after restart; opening a missing session is refused.
- [ ] AC-16 Boot resets every `working` session to `idle`; other statuses and `unread` stay.
- [ ] AC-17 Boot deletes `<data>/{generations,brand-sessions,brand-kits}` once and writes `<data>/.harness-wipe-v1`; `sessions/` and W5's `kits/` are never touched; with the marker present nothing is deleted.
- [ ] AC-18 Boot drops tabs of deleted sessions (active falls back as in AC-12).
- [ ] AC-19 The EventBus stamps `seq` per session starting at 1, rising by exactly 1, independent per session.
- [ ] AC-20 The kernel `ChatLog` port (`createChatLog`): `add`/`patch` stamp through the bus (pushed) and are appended to `chat.ndjson` in seq order before resolving; a `transient` patch is pushed, never saved; `read` folds the file (missing → empty). `status`/`queue` events are never saved.
- [ ] AC-21 After restart the seq continues from the highest saved seq (`lastSeqSync`, asked once per session); the bus itself writes no files.
- [ ] AC-22 Every session event is pushed on `session:event`; `jobChanged` pushes `jobs:changed {job: JobSummary}` (no payload); `lastQueue(id)` returns the queue of the last `queue` event; `sessionsChanged` calls in one tick coalesce into one push with fresh summaries.
- [ ] AC-23 Folding `chat.ndjson`: patches merge only when still a valid ChatBlock; unknown ids, repeated block ids, corrupt lines skipped. `chat:open` returns `ChatLog.read` + `bus.lastQueue` + `TurnRunner.isRunning` as `{blocks, lastSeq, queue, isRunning}`; unknown session refused.
- [ ] AC-24 `chat:send` returns once accepted. Text: duplicate mentions, mentions `ElementResolver.get` cannot find, and gone attached images (W7 `AttachmentService.resolve`) are refused before any turn; otherwise text, image ids and mentions go to `TurnRunner.send` with the mode (default `queue`).
- [ ] AC-25 Answers: refused when the questions block is missing, answered or superseded, or an answer names an unknown question; else the block gets `answers` (saved patch) and a prompt naming the answers is sent.
- [ ] AC-26 Plan decision: refused when missing or decided; else patched and sent (note included).
- [ ] AC-27 Output decision: refused when missing, decided or removed; else patched and sent.
- [ ] AC-28 `chat:cancelQueued` and `chat:cancel` go to the TurnRunner; `chat:retry` only after a last error block with `canRetry`.
- [ ] AC-29 Every W4 channel parses input before the handler (bad input never reaches it) and parses the output; Zod defaults apply. `composeHandlers` merges W4's groups with W1/W2/W3/W5/W7's and throws on a channel handled twice.
- [ ] AC-30 `settings:get` → `{researchEnabled: true, maxConcurrentTurns: 3}` by default; `settings:update` accepts 1..8, saves, notifies listeners; out-of-range values save nothing. `settingsBackend` maps `research.enabled` / `turns.maxConcurrent` in `settings.json`.
- [ ] AC-31 `app:getInfo` returns name, version, platform.

Renderer (`components/{shell,chat}`, `lib/{sessions,chat}`):

- [ ] AC-32 Status view: Working (accent, pulsing), Needs you (warning), Done (success), Failed (error), Idle (neutral); sidebar rows sort by `updatedAt` (newest first) and mark unread/open/active.
- [ ] AC-33 SessionSidebar shows "New chat", each session's title, status label, unread marker and Rename/Delete actions.
- [ ] AC-34 Rename dialog shows the current title; Delete dialog asks "Delete “<title>”?" and, for a working session, says the agent and its jobs are stopped first.
- [ ] AC-35 Tab-strip reducer: `tab-limit` keeps tabs and opens the prompt; choosing a tab yields `{id: requested, closeId}`; ok/tabs/dismiss close the prompt.
- [ ] AC-36 SessionTabs renders a tab per open session in order (active selected, "Close <title>", New chat); unknown summaries show "Loading…"; TabLimitDialog lists open tabs.
- [ ] AC-37 `applySessionEvent` ignores other sessions and seq ≤ lastSeq, asks for reload on a gap, applies block (no duplicate ids), patch (only valid merges), status (activity cleared when not working), queue.
- [ ] AC-38 `fromOpened` + `applyBuffered`: events received during `chat:open` apply in seq order after it, ≤ lastSeq dropped, gap → reload.
- [ ] AC-39 Composer: trimmed text message, deleted mentions dropped, empty refused with the schema message; idle vs running view (Stop, "Send now" = interrupt, Enter = queue, never locked). Inserting mentions is W7's `applyMention`/`addMention` (spec 053).
- [ ] AC-40 ChatView renders text, questions, plan, job, output, note, error blocks (`data-block`), Approve/Request changes on undecided outputs, "Removed" on rolled-back ones, Retry, queued messages with Remove, Stop/Send now while running. Job blocks default to W3's `JobChip({jobId,label})`, outputs to W7's `OutputPreview({detail,versionId,size:'block'})` (overridable for tests); ChatComposer wires W7's `useMentionPicker` + `MentionPicker` with keys kept in the textarea.
- [ ] AC-41 Home landing: "What do you want to make?" prompt box, Recent (first 5) only when sessions exist; a written prompt becomes the `sessions:create` message, empty → blank chat.
- [ ] AC-42 BottomBar renders W3's `QueueButton({onOpenSession})` (button + sheet) and module health; HarnessShell orders sidebar, tabs over the page, bottom bar.
- [ ] AC-43 The renderer marks a session read when it is the unread active tab and the window has focus (no OS notifications or Dock badge in v1).

Chat readers for W7 (`sessions/readers.ts`):

- [ ] AC-44 `markRemoved(ref, versionIds, removed)` saves a `{removed}` patch on the matching `output` blocks only.
- [ ] AC-45 `mentionedIds()` lists element ids mentioned in user messages of all sessions, once each.
- [ ] AC-46 `isSent(sessionId, attachmentId)` is true only when a user message of that session carries it.
- [ ] AC-47 `logs(sessionId?)` returns `{id, title, blocks}` for one session or all.

## Design

- **UI:** `components/shell/` HarnessShell (Astryx AppShell), SessionSidebar (SideNav, StatusDot, row menu), SessionRenameDialog, SessionDeleteDialog, SessionTabs, TabLimitDialog, HomeLanding, BottomBar. `components/chat/` ChatView, ChatTranscript, ChatBlockView, ChatComposer (Astryx ChatComposer), QueuedMessages. Components take props only; hooks (`lib/sessions/use-sessions.ts`, `lib/chat/use-session-chat.ts`, P1-14) subscribe to `sessions:changed` / `session:event` (subscribe first, buffer, then `chat:open`, AC-38). W3's `QueueButton`/`JobChip` and W7's `MentionPicker`/`OutputPreview` are rendered by BottomBar, ChatBlockView and ChatComposer (overridable props keep the static-markup tests independent of their hooks).
- **Logic (main):** `sessions/service.ts` (+ `status.ts`, `title.ts`), `sessions/tabs-service.ts` (+ pure `tabs.ts`), `sessions/chat-log.ts` (kernel `ChatLog`), `sessions/readers.ts` (W7's chat readers), `sessions/chat/{service,validate,prompt}.ts`, `harness/events.ts` (EventBus + `lastQueue`, no file writes), `boot/{index,stale,legacy-wipe,prune-tabs,app-settings}.ts`. `sessions/fakes{,-chat}.ts` are test-only.
- **IPC:** `contract-sessions.ts` (11 channels, `TabsResult`), `contract-chat.ts` (5 channels, `ChatOpened`), `contract-app.ts` (`app:getInfo`, `settings:get`, `settings:update`, `AppSettings`). Registry `ipc/harness/register.ts`, handlers `ipc/harness/handlers/{sessions,chat,app}.ts`, `index.ts` (`createW4Handlers`, `composeHandlers` for the other workstreams' `{engine,tools,jobs,outputs,elements,brand}.ts`), preload `preload/harness/index.ts`. Push events are the kernel's `harnessEvents`.
- **Data:** `<data>/sessions/<id>/session.json` (Session, kernel) and `chat.ndjson` (one `SessionEvent` of type block/patch per line, with seq). `<data>/ui/tabs.json` (TabsState). `<data>/.harness-wipe-v1`. `settings.json` has `turns.maxConcurrent` (schema done in `src/shared/settings.ts`, owned by W4). Deleted sessions go to W7's trash.
- **Decisions (lead, kernel v2):** delete cancels turn + jobs then trashes (dialog says so); `working` while a waited-on job is pending; failed → unread; sidebar by `updatedAt`; no OS notifications/Dock badge in v1.

## Prior art

Orca (MIT): one status glyph set for rows and tabs, unread instead of OS pings for chat turns. Emdash (Apache-2.0): reset stale working on boot. Crystal (MIT): "completed, unviewed" → our `unread`. Ideas only, no code copied (`docs/research/harness-apps-and-media.md`). UI from Astryx components. The old `chat-state.ts`/`ChatComposerBar.tsx` queue/steer logic is reused in spirit.

## Old files to delete

- **Phase 0:** `src/main/ipc/register.ts`, `src/main/ipc/handlers/**` (kept domains move to `ipc/harness/handlers/`), `src/preload/index.ts` (→ `preload/harness`), `src/main/generations/**`, `src/main/brand-session/**`, `src/shared/{generation,brand-session,blocks,chat}.ts` (+ tests), `src/shared/ipc/contract-brandsession.ts`, `contract.ts`, app/settings entries of `contract-core.ts`; renderer `Shell.tsx`, `AppSideNav.tsx`, `HomePage.tsx`, `home/**`, `ChatPage`, `ChatBody`, `ChatTranscript`, `ChatComposerBar`, `ChatHeader`, `BrandSessionPage`, `QueuedCards`, `RunningPill`, `lib/{chat-state,chat-view,use-chat,use-generations,home-view,landing-view,brand-session-view,use-brand-session,use-context-parts,use-run-actions}.ts` (+ tests).
- **Phase 1 (W4):** `lib/sessions/harness-ipc.ts` (after P0-4), `lib/sessions/not-implemented.ts`, old `lib/nav-view.ts` entries for removed pages.

## Tasks

Phase 0 (cutover, one builder):

- [ ] P0-1 feat(ipc): harnessContract spreads kept domains (modules, voices, storage, activity, diagnostics, appdata, media); `contract-app` replaces `app:*`/`settings:*` of core.
- [ ] P0-2 feat(ipc): `registerHarnessIpc` real + every channel handled (unbuilt ones `notImplemented`); `handlers/index.ts` composes all groups as full `HarnessHandlers`.
- [ ] P0-3 feat(preload): `preload/harness` becomes the preload; `index.d.ts` uses `HarnessApi`.
- [ ] P0-4 refactor(renderer): `lib/ipc.ts` typed on the harness contract; drop `harness-ipc.ts`.
- [ ] P0-5 feat(boot): implement `wipeLegacyData` (AC-17) and call it in `main/index.ts` before IPC.
- [ ] P0-6 refactor: delete the Phase 0 files above; App.tsx renders a placeholder HarnessShell with Setup/Settings reachable.

Phase 1 (W4, one commit each, rename pending tests when green):

- [ ] P1-1 feat(sessions): title and status rules (AC-3 title, AC-8 rule, AC-9).
- [ ] P1-2 feat(sessions): pure tab rules (AC-10..13, AC-18 pure).
- [ ] P1-3 feat(sessions): ChatLog port, fold/append, chat readers (AC-20, AC-21 files, AC-23 fold, AC-44..47).
- [ ] P1-4 feat(harness): EventBus (AC-19..22).
- [ ] P1-5 feat(sessions): tabs service (AC-14, AC-15).
- [ ] P1-6 feat(sessions): session service (AC-1..8).
- [ ] P1-7 feat(chat): chat service (AC-23..28).
- [ ] P1-8 feat(boot): stale reset, prune tabs, bootHarness (AC-16, AC-18).
- [ ] P1-9 feat(settings): app settings service + settings.json backend, registry and composeHandlers (AC-29..31). (`turns.maxConcurrent` schema is already in `src/shared/settings.ts`.)
- [ ] P1-10 feat(renderer): status/sidebar/tab-strip/home view-models (AC-32, 35, 36 items, 41, 43).
- [ ] P1-11 feat(renderer): chat event application and composer (AC-37..39).
- [ ] P1-12 feat(renderer): sidebar, dialogs, tabs, tab-limit dialog (AC-33, 34, 36).
- [ ] P1-13 feat(renderer): chat view, transcript, block view, composer, queued (AC-40).
- [ ] P1-14 feat(renderer): HomeLanding, BottomBar, HarnessShell, hooks, App wiring with W3/W7 slots (AC-41, 42).

## Kernel change requests

All resolved in kernel v2: `TurnRunner.cancelQueued/retry/idle` (local `ChatTurns` dropped), patch `transient`, `ChatLog` port (implemented by `sessions/chat-log.ts`), and W4 owns `src/shared/settings.ts` (`turns.maxConcurrent` 1..8, default 3; research switch) — done in this phase with a passing test. `TurnRunner` has no `queued()`, so `chat:open` takes the queue from the bus (`lastQueue`).

## Cross-workstream requests

- W1: call `SessionService.report(id, trigger)` on every turn start/end/fail/stop and waited-job change; write transcript blocks through `ChatLog` (streaming text as `transient` patches); write the user block when a message is delivered; read the turn limit from `AppSettingsService.get()`/`onChange`; `handlers/engine.ts`.
- W3: `QueueButton({onOpenSession})` and `JobChip({jobId,label})` are used as written; `JobQueue.list/cancel` for delete (AC-6); `handlers/jobs.ts`.
- W7: `MentionPicker`/`useMentionPicker`/`applyMention`/`addMention`/`keepMentionsInText` used as written; `OutputPreview` gets `outputs:get` details from the chat hook; `ChatReaders` (AC-44..47) are W4's answer to spec 053's requests; session delete uses `Trash.put(path, {kind:'session', title})` — restore of a session is W7's `onRestore('session')`, which should call `sessions:changed`; `handlers/{outputs,elements}.ts`.
- W2/W5: `handlers/{tools,brand}.ts`; W2/W6 honour `researchEnabled`. W5's `<data>/kits/` is outside the legacy wipe.
- All: export a factory per handler file returning `Pick<HarnessHandlers, …>`; P0-2 passes them to `composeHandlers`.

## Open questions

- None open. Lead decisions applied: delete = cancel + trash, failed → unread, no OS notifications/Dock badge in v1, sidebar by `updatedAt`, `working` while a waited-on job is pending.
