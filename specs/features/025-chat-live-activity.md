---
id: 025
title: Chat live activity, queued messages, running pill, centered column (Orca-like)
status: done # draft | approved | in-progress | done
---

## Goal

While Claude works the user can see what it is doing and is never locked out. Behaviour follows the Orca chat (owner screenshots): a live activity timeline inside the assistant message that collapses to "Worked for 59s" when the turn ends, a composer that stays usable (messages wait as queued cards), a "N running" pill, hover actions, and one centered column.

## Prior art (ADR 0018)

- **Orca (stablyai/orca, MIT, researched in `024-orca-chat-and-streaming` scratch file):** reasoning row collapsed by default and keyed by block id, one live activity line at the end of the turn, queued user messages as cards above the composer with "send now", queue pauses when a turn fails, per-turn collapsed status. Patterns only; no code copied (their components are tightly coupled to their store and journals).
- **Astryx (MIT, dependency):** `ChatLayout`, `ChatMessage`, `ChatMessageBubble`, `ChatComposer`, `Card`, `Badge`, `ProgressBar`, `Spinner`, `Popover`/`Disclosure` style parts; nothing new added.
- **Considered, not adopted:** assistant-ui and shadcn ai-elements (Tool, Reasoning, Queue components): each brings its own runtime and design language, and Astryx already covers the primitives.

## Scope (renderer only)

- **Live activity:** a current-step line (`Thinking…`, `Searching the web for X`, `Reading page host`, `Calling make_voiceover`, `Rendering draft 40%`, `Writing…`) with ticking elapsed time, above a timeline of the steps so far: streamed thinking, tool rows with running/done/failed and their own elapsed time, research rows. Fed by the existing blocks (`thinking`, `tool`, `research`, `progress`) and the streaming events of spec 023. Never a bare spinner.
- **Worked row:** when a turn ends the steps fold into `Worked for 59s ›` (real start and end), expandable to the step list; the answer and cards stay visible below. The duration comes from the saved `turn` block; chats without one read `Worked · N steps` (nothing invented).
- **Never locked composer:** typing and Enter always work. While Claude works a message becomes a queued card above the composer (edit, cancel, `Send now`); Stop is its own control. the queue lives in the main process (spec 024) and is drawn from `queue` events. `Send now` interrupts the turn and sends that message first.
- **N running pill** above the composer: the agent turn and every render in `queued`/`running`/`retrying`; expands to the items (with progress where known).
- **Hover actions** under each assistant message: Copy, and a time only when one is known (block `startedAt` or live arrival time). Reply, fork and jump are not built (no such feature).
- **Composer:** auto-grow, Enter / Shift+Enter, a context line (kind and destination, brand kit, web research) from real data. No attach button, no model/effort label: the app does not know the model or effort in use (the CLI is started without `--model`; the init event is not parsed).
- **Result card:** a compact "Created v2 · draft · 0:12 · 1080x1920" line for results (existing result and version data; the duration is shown only when the version data has it).
- **Layout:** one centered column (max width token `--mw-chat-width`, 16px gutters on narrow windows) for transcript, cards, queued cards, pill and composer; header stays full width. User messages sit on the LEFT of the column in a subtle filled bubble that hugs its content (max 80%). Form fields use two columns for short fields on wide cards.
- **Attachments UI (presentational only):** `AttachmentThumbs` (row of small rounded thumbnails above a user message) and `AttachmentChips` (composer strip with remove buttons), fed by an optional `attachments` prop. No paste, library or main-process handling.

## Main-process contract (reconciled with spec 024)

The first renderer build assumed shapes the harness had not defined yet (`thinking.isDone`, `tool`, `startedAt`, a local queue behind a `ChatPort`). After merging spec 024 the renderer uses the real ones: blocks carry `at`; `thinking`, `tool-call` and `turn` blocks and the `streaming`/`endedAt` flags come from `src/shared/blocks-stream.ts`; `status` events carry `activity` and the turn clock; the queue is the main-process queue (`queue` events, `chat:send` with `mode`, `chat:cancelQueued`). Edit = `cancelQueued` then text back into the composer; Send now = `cancelQueued` then `chat:send` with mode `interrupt`. "Worked for Xs" reads the saved `turn` block (stored, so reopened chats show real durations; `Stopped after` / `Failed after` for those outcomes; chats from before spec 024 read `Worked · N steps`). A block still marked `streaming` (or a tool call still `running`) while no turn runs is shown as finished/stopped. There is no "paused" queue state: main keeps delivering after a failed turn.

## Acceptance criteria

- [x] Pure helpers tested: run and arrival stamps, turn grouping, activity line, elapsed format, queue, running items, context line, created-result line, attachment strip.
- [x] Verified in the running app over CDP with the `mw-chat-replay` fixture: live timeline, collapse to Worked row and expand, queued card flow, running pill, hover copy, centered column at wide and narrow widths.

## Verification

Verified in the running app over CDP (dark theme): replayed turn with thinking, a search tool, research row, a voiceover tool and render progress (live line "Rendering draft 80%" with ticking time, tool rows with Done and elapsed), collapse to "Worked for 10s" and expand, a message typed mid-turn becoming a queued card (Queued, Edit, Cancel, Send now) and being delivered when the turn ended (a real Claude turn ran, then Stop returned the composer to idle), the "N running" pill, hover Copy and clock time, the created-result row, centered column at 1280 and 640 wide. Not verified: Send now against a real interrupt, the paused queue after a failure in the app (unit-tested only), the light theme, real streamed thinking and tool events (the harness does not emit them on this base; the real turn only produced whole text blocks), the two-column form grid in the app, attachment components in the app (rendered in tests only). At 640 wide the composer is 12px further in than the messages.

## Out of scope

Attach/paste/library handling, message editing after send, reply/fork, model and effort picker, persisted run times.

## Tasks

- [x] spec
- [x] times in state and stream events
- [x] turn grouping, activity line, worked row
- [x] queue and send port
- [x] running pill, context line, hover actions, created line
- [x] centered column, user bubble, form grid
- [x] attachments presentational components
- [x] verify in the app, mark done

## Open questions

- None.
