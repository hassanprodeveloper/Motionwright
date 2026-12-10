---
id: 050
title: Sessions, tabs, shell, chat UI, Setup and Settings (W4)
status: draft
---

## Goal

Every chat is a session: a sidebar lists them by last activity with one status set, open sessions are tabs (max 8) that survive restart, Home starts a new chat, the chat view shows every harness block, steers or queues messages and never loses an event, and Setup/Settings run on the harness (PRD R1, R2, R8, R9; ADR 0020, 0023).

## User stories

- As a creator, I want to type what I want on Home and land in a new chat that starts working, so I never pick a flow.
- As a creator, I want to see at a glance which chats work, need me, finished or failed, so I can switch to the one that needs me.
- As a creator, I want my open tabs back after a restart, and a clear choice when I open a 9th.
- As a creator, I want to answer questions, approve plans and outputs, and send a follow-up while the agent works.
- As a creator, I want to set up the engine and choose how many chats run at once.

## Acceptance criteria

Status and unread are written by W1 only (BUILD-PLAN review round 1). W4 clears unread (`markRead`) and resets stale status at boot.

Sessions and store (`src/main/sessions`):

- [x] AC-1 `sessions:list` returns every top-level session as a SessionSummary, newest activity (`updatedAt`) first.
- [x] AC-51 `sessions:list` (and so the sidebar) leaves out sessions with a `parentSessionId` (future sub-agents, kernel `Session.profile`/`parentSessionId`). Deleting a session that has children is out of scope for now.
- [x] AC-2 `sessions:create {}` makes an idle "New chat", opens it as the active tab, pushes `sessions:changed`, sends nothing.
- [x] AC-3 With a first message the title comes from it (first line, spaces collapsed, ≤ 60 chars at a word boundary + "…") and the message goes through `ChatService.send(id, message, 'queue')` (all `chat:send` checks). A full tab strip still creates the session and returns `tab-limit`.
- [x] AC-4 `FirstMessage` (contract) accepts `text` + mentions only: no attachments (Home creates, then sends images with `chat:send`), no other kinds, not empty. A refused first message leaves no session and no tab.
- [x] AC-5 `sessions:rename` trims, validates 1..80, bumps `updatedAt`, pushes `sessions:changed`; unknown id → "This session does not exist."
- [x] AC-6 `sessions:delete`, in order: clear `state.waitingOn` (function-form `update`, touch:false, so a parallel tool write is not lost), cancel the turn and unfinished jobs, `turns.idle`, close the tab, `Trash.put(<data>/sessions/<id>, {kind:'session', title})` (a move, never a hard delete), push `sessions:changed`. The test checks `waitingOn` is `[]` before `turns.cancel`, the tabs write is in the op order, and the folder has left `<data>/sessions`. An idle session is trashed the same way; unknown id refused.
- [x] AC-7 `sessions:markRead` clears `unread` without moving `updatedAt`; no write when already read.
- [x] AC-8 `SessionStore.update(id, patch | (current) => patch, opts)` is serialised per session; the function form runs inside the lock on the fresh session, so a concurrent add and remove on `state.waitingOn` both survive. A failed update does not block the next. Every workstream writes `session.json` only through it.
- [x] AC-9 `SessionStore.update(..., {touch:false})` keeps `updatedAt`; `list()` sorts by `updatedAt` (ties by id).
- [x] AC-50 `createSessionAccess(store)` (`sessions/state-access.ts`, for W2's `createContextFactory`): `loadSession(id)` returns the session or undefined; `updateState(id, StatePatch)` merges an object or function patch (kernel `StatePatch`, `src/main/tools/types.ts`) into the fresh `state` through the function-form update, keeping other keys; parallel function patches on `waitingOn`/`loadedTools` both survive; unknown id → "This session does not exist."

Tabs:

- [x] AC-10 Opening a tab appends and activates it; an open tab is only activated.
- [x] AC-11 Opening a 9th tab returns `{kind:'tab-limit', tabs (unchanged), requested}`; with `closeId` that tab closes and the new one opens active in one write; a `closeId` that is not open is refused.
- [x] AC-12 Closing the active tab activates the right neighbour, else the left, else null.
- [x] AC-13 `sessions:reorderTabs` accepts only a permutation of the open tabs.
- [x] AC-14 `sessions:activateTab` activates an open tab and marks its session read; a tab that is not open is refused.
- [x] AC-15 Tabs are saved in `<data>/ui/tabs.json` and read back after restart; opening a missing session is refused.

Boot (`src/main/boot`):

- [x] AC-16 `bootHarness(store, jobs)` runs after `queue.recover()`: first every every `working` session becomes `idle` (touch: false) unless one of its `waitingOn` jobs is still `queued`; other statuses and `unread` stay. Then it prunes tabs (AC-18). It never wipes.
- [x] AC-17 The legacy wipe deletes `<data>/{generations,brand-sessions,brand-kits}` once and writes `<data>/.harness-wipe-v1`; `sessions/` and W5's `kits/` are never touched; with the marker present nothing is deleted. `wipeLegacyData()` runs first at boot, before `queue.recover()`; built in Phase 0 (tests in `boot/legacy-wipe.pending.test.ts`).
- [x] AC-18 Boot drops tabs of deleted sessions (active falls back as in AC-12).

Events and chat log:

- [x] AC-19 The EventBus stamps `seq` per session starting at 1, rising by exactly 1, independent per session.
- [x] AC-20 The kernel `ChatLog` (`createChatLog`): `add`/`patch` stamp through the bus (pushed) and are appended to `chat.ndjson` in seq order before resolving; a `transient` patch is pushed, never saved; `read` folds the file (missing → empty). `status`/`queue` events are never saved.
- [x] AC-21 After restart the seq continues from the highest saved seq (`lastSeqSync`, asked once per session); the bus writes no files.
- [x] AC-22 Every session event is pushed on `session:event`; `jobChanged` pushes `jobs:changed {job: JobSummary}` (no payload); `lastQueue(id)` returns the queue of the last `queue` event; `sessionsChanged` calls in one tick coalesce into one push.
- [x] AC-23 Folding `chat.ndjson` merges patches only when still a valid ChatBlock and skips unknown ids, repeated block ids and corrupt lines. `bus.currentSeq(id)` counts live-only events too. `chat:open` returns `{blocks, lastSeq: max(read lastSeq, bus.currentSeq(id)), queue: bus.lastQueue(id), isRunning}`, so live-only events never cause a reload loop; unknown session refused.

Chat (`src/main/sessions/chat`):

- [x] AC-24 `chat:send` returns once accepted (queued messages keep their `mentions`, `QueuedMessage.mentions` in `blocks-stream.ts`). Text: duplicate mentions, mentions `ElementResolver.get` cannot find, and gone attached images (W7 `AttachmentService.resolve`) are refused before any turn; otherwise text, image ids and mentions go to `TurnRunner.send` with the mode (default `queue`).
- [x] AC-25 Answers: refused when the questions block is missing, answered or superseded, or an answer names an unknown question; else a saved `answers` patch and a prompt naming the chosen answers only.
- [x] AC-26 Plan decision: refused when missing or decided; else patched and sent (note included).
- [x] AC-27 Output decision: refused when missing, decided or removed; else patched and sent.
- [x] AC-28 `chat:cancelQueued`/`chat:cancel` go to the TurnRunner; `chat:retry` only after a last error block with `canRetry`; all three refuse an unknown session.
- User block rule: the TurnRunner (W1) writes the user text block when a message is delivered. For answers and decisions the prompt is a short readable line ("Answered “Style”: Bold"), so that block is the summary; W4 writes no extra block.

IPC and settings:

- [x] AC-29 `registerHarnessIpc` parses input before the handler ("Invalid input for <channel>: …") and the output after ("Invalid output from <channel>: …"); Zod defaults apply. Phase 0 builds it plus a "not built yet" filler (tests in `ipc/harness/register.pending.test.ts`). `composeHandlers(contract, groups)` (P1-13, tests in `ipc/harness/compose.pending.test.ts`) checks at runtime that every contract channel is handled exactly once (missing, duplicate and unknown channels throw, naming them).
- [x] AC-30 `settings:get` → `{researchEnabled: true, maxConcurrentTurns: 3, voicePackSkipped: false}` by default; `settings:update` takes any of the three keys (Setup's voice-pack card sets `voicePackSkipped`), accepts turns 1..8, saves, notifies listeners; out-of-range refuses with `TURNS_RANGE_MESSAGE` ("Choose between 1 and 8 turns at once.") and saves nothing. `current()` is a sync snapshot (defaults before `load()`, then kept fresh on update). `settingsBackend` maps `research.enabled` / `voicePack.skipped` / `turns.maxConcurrent` in `settings.json`.
- [x] AC-31 `app:getInfo` returns name, version, platform.

Renderer (`components/{shell,chat}`, `lib/{sessions,chat}`):

- [x] AC-32 Status view: Working (accent, pulsing), Needs you (warning), Done (success), Failed (error), Idle (neutral); sidebar rows sort by `updatedAt` and mark unread/open/active (a failed off-tab session shows Failed + unread).
- [x] AC-33 SessionSidebar shows "New chat", each session's title, status label, unread marker and Rename/Delete actions.
- [x] AC-34 Rename dialog shows the current title; Delete dialog asks "Delete “<title>”?" and, for a working session, says the agent and its jobs are stopped first.
- [x] AC-35 Tab-strip reducer: `tab-limit` keeps tabs and opens the prompt; choosing a tab yields `{id: requested, closeId}`; ok/tabs/dismiss close the prompt.
- [x] AC-36 SessionTabs renders a tab per open session in order (active selected, "Close <title>", New chat); unknown summaries show "Loading…"; TabLimitDialog lists open tabs.
- [x] AC-37 `applySessionEvent` ignores other sessions and seq ≤ lastSeq, asks for reload on a gap, applies block (no duplicate ids), patch (only valid merges), status, queue; the event after an open with `lastSeq = bus seq` applies without reload.
- [x] AC-38 `fromOpened` + `applyBuffered`: events received during `chat:open` apply in seq order after it, ≤ lastSeq dropped, gap → reload. `openSessionChat` (`lib/chat/open-session-chat.ts`, the core of `use-session-chat`) subscribes first, buffers, then calls `chat:open`, applies the buffer, applies live events, re-opens on a gap and ignores a late open after `stop`.
- [x] AC-39 Composer: trimmed text message, deleted mentions dropped (W7 `keepMentionsInText`), empty refused with the schema message; idle vs running view (Stop, "Send now" = interrupt, Enter = queue, never locked).
- [x] AC-40 ChatView renders text, questions, plan, job, output, note, error blocks (`data-block`), Approve/Request changes on undecided outputs, "Removed" on rolled-back ones, Retry, queued messages with Remove, Stop/Send now while running. Defaults: job → W3 `JobChip({jobId,label})`, output → W7 `OutputPreview({detail,versionId,size:'block'})`. ChatComposer wires W7 `useMentionPicker` + `MentionPicker` with keys kept in the textarea.
- [x] AC-41 Home: "What do you want to make?" prompt box, Recent (first 5) only when sessions exist; a written prompt becomes the `sessions:create` message, empty → blank chat.
- [x] AC-42 BottomBar defaults to W3 `QueueButton({onOpenSession})` and shows module health; HarnessShell orders sidebar, tabs over the page, bottom bar.
- [x] AC-43 The renderer calls `markRead` when the session is the unread active tab and the window has focus (main always sets unread; no OS notifications or Dock badge in v1).
- [x] AC-48 Settings General panel: "Web research" switch and "Turns at once" (1..8, "3 (default)"), each change one `settings:update` key.
- [x] AC-49 Setup: engine card on W1's `engine:*` (ready / install / update / sign in / broken, Re-check always; `isReady` gates the readiness screen), plus the kept modules list and voice-pack card.

Chat readers for W7 (`sessions/readers.ts`):

- [x] AC-44 `markRemoved(ref, versionIds, removed)` saves a `{removed}` patch on the matching `output` blocks only.
- [x] AC-45 `mentionCounts()` returns `Map<elementId, number>`: one count per sent user message (across all sessions) that mentions the element; repeats inside one message count once. Two messages mentioning the same element → 2.
- [x] AC-46 `isSent(sessionId, attachmentId)` is true only when a user message of that session carries it.
- [x] AC-47 `logs(sessionId?)` returns `{id, title, blocks}` for one session or all, newest activity first.

## Design

- **UI:** `components/shell/` HarnessShell (AppShell), SessionSidebar (SideNav, StatusDot, row menu), SessionRenameDialog, SessionDeleteDialog, SessionTabs, TabLimitDialog, HomeLanding, BottomBar (+ `default-queue.ts`), GeneralSettings, EngineSetupCard. `components/chat/` ChatView, ChatTranscript, ChatBlockView (+ `default-renderers.ts`), ChatComposer, QueuedMessages. Components take props; hooks `lib/sessions/use-sessions.ts` and `lib/chat/use-session-chat.ts` (P1-20) subscribe first, buffer, then `chat:open` (AC-38). Setup page and readiness screen are ported from the kept old files (`git show main:<path>`) onto `engine:*`; the Settings dialog keeps its kept panels and swaps General/Claude for GeneralSettings/EngineSetupCard.
- **Logic (main):** `sessions/{store,service,tabs-service,tabs,title,chat-log,readers}.ts`, `sessions/chat/{service,validate,prompt}.ts`, `harness/events.ts` (seq, push, `lastQueue`, `currentSeq`; no file writes), `sessions/state-access.ts`, `boot/{index,stale,legacy-wipe,prune-tabs,app-settings}.ts`, `lib/chat/open-session-chat.ts`. Test-only: `sessions/fakes{,-chat,-service}.ts`.
- **IPC:** `contract-sessions.ts` (11 channels, `FirstMessage`, `TabsResult`), `contract-chat.ts` (5 channels, `ChatOpened`), `contract-app.ts` (`app:getInfo`, `settings:get`, `settings:update`). `ipc/harness/register.ts`, `handlers/{sessions,chat,app}.ts`, `handlers/index.ts` (`createW4Handlers`, `composeHandlers`), `preload/harness/index.ts`.
- **Data:** `<data>/sessions/<id>/session.json` (writes serialised per session), `chat.ndjson` (block/patch SessionEvents with seq), `<data>/ui/tabs.json`, `<data>/.harness-wipe-v1`, `settings.json` `turns.maxConcurrent` (schema in `src/shared/settings.ts`, owned by W4).

## Prior art

Orca (MIT): one status glyph set for rows and tabs, unread instead of OS pings. Emdash (Apache-2.0): reset stale working on boot. Crystal (MIT): "completed, unviewed" → `unread`. Ideas only, no code copied (`docs/research/harness-apps-and-media.md`). UI from Astryx. Old Setup/readiness/settings files are ported.

## Tasks

Phase 0 is defined in `docs/BUILD-PLAN.md` ("Phase 0: cutover"); it deletes all old code, swaps the contract and preload, implements W4's `registerHarnessIpc` + a "not built yet" filler and `wipeLegacyData` (AC-17 via `legacy-wipe.pending.test.ts`, AC-29 via `register.pending.test.ts`; rename those on their own); it ports `use-voice-pack.ts` to `settings:update {voicePackSkipped}` and renders W4's shell stubs. No W4 task deletes old code.

Phase 1 (one Conventional Commit each; rename pending tests when green):

- [x] P1-1 feat(sessions): title from first message (AC-3 title).
- [x] P1-2 feat(sessions): pure tab rules (AC-10..13, AC-18 pure part).
- [x] P1-3 feat(sessions): chat log fold and files (AC-21 files, AC-23 fold).
- [x] P1-4 feat(sessions): ChatLog port (AC-20).
- [x] P1-5 feat(sessions): chat readers for W7 (AC-44..47).
- [x] P1-5b feat(sessions): session state access for tools (AC-50).
- [x] P1-6 feat(harness): EventBus with currentSeq and lastQueue (AC-19, 21, 22, 23 currentSeq).
- [x] P1-7 feat(sessions): tabs service (AC-14, 15).
- [x] P1-8 feat(sessions): session list (top-level only), create, rename (AC-1..5, 51).
- [x] P1-9 feat(sessions): session delete to trash and markRead (AC-6, 7).
- [x] P1-10 feat(chat): chat service open, send, decisions, cancel, retry (AC-23..28).
- [x] P1-11 feat(settings): app settings service, snapshot and settings.json backend (AC-30).
- [x] P1-12 feat(boot): stale reset, tab pruning, `bootHarness(store, jobs)` = reset then prune (AC-16, 18).
- [x] P1-13 feat(ipc): composeHandlers runtime check (AC-29 composition, `compose.pending.test.ts`) and app handlers (AC-31). Phase 0 built `registerHarnessIpc` + filler.
- [x] P1-14 feat(renderer): status, sidebar, tab-strip and home view-models (AC-32, 35, 36 items, 41, 43).
- [x] P1-15 feat(renderer): chat event application and composer (AC-37..39).
- [x] P1-16 feat(renderer): sidebar, dialogs, tabs, tab-limit dialog (AC-33, 34, 36).
- [x] P1-17 feat(renderer): chat view, transcript, block view with W3/W7 defaults, composer with W7 picker, queued (AC-40).
- [x] P1-18 feat(renderer): Settings general panel and engine card; port Setup page and readiness screen to `engine:*` (AC-48, 49).
- [x] P1-19 feat(renderer): HomeLanding, BottomBar with QueueButton, HarnessShell (AC-41, 42).
- [x] P1-20 feat(renderer): `openSessionChat` (AC-38 hook test), `use-sessions`/`use-session-chat` hooks and App wiring; remove `lib/sessions/{not-implemented,harness-ipc}.ts` if Phase 0 left them.

Phase 2 (integration, W4 part):

- [x] P2-1 feat(main): build store, bus (`savedSeq = lastSeqSync`), ChatLog, readers (to W7), `createSessionAccess(store)` (`{loadSession, updateState}` to W2's `createContextFactory`), sessions, tabs, chat, settings (`load()` at boot, `current()` to W1); `composeHandlers(harnessContract, [W4, engine, tools, jobs, outputs, elements, brand])` → `registerHarnessIpc`.
- [x] P2-2 feat(main): wire `queue.onChange → bus.jobChanged`; boot order `wipeLegacyData()` → `queue.recover()` → `bootHarness()` (stale reset, then tab pruning) → W1 `startAutoResume()`.

## Cross-workstream requests

- W1: owns session status and unread (sets unread on done/failed/needs-you); writes transcript blocks through `ChatLog` (streaming as `transient`); writes the user block on delivery (rule above); reads `AppSettingsService.current().maxConcurrentTurns`.
- W3: `QueueButton({onOpenSession})`, `JobChip({jobId,label})` used as written; `JobQueue.list/cancel/get` for delete and boot reset.
- W2: `createSessionAccess(store)` → `loadSession`, `updateState(sessionId, StatePatch)` (AC-50).
- W7: `MentionPicker`/`useMentionPicker`/`keepMentionsInText`, `OutputPreview` used as written; `ChatReaders` (AC-44..47; `mentionCounts()` replaces `mentionedIds`); session restore via `Trash.onRestore('session')` pushes `sessionsChanged`; `AttachmentService.resolve` as the image check.
- All: handler files export a factory returning `Pick<HarnessHandlers, …>` for `composeHandlers`.

## Open questions

- None. Lead decisions applied (review rounds 1 and 2).
