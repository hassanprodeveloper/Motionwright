---
id: 023
title: Chat experience (pinned composer, anchored transcript, in-chat cards)
status: done # draft | approved | in-progress | done
---

## Goal

The generation page behaves like a chat app (Claude, Codex, Gemini): a scrolling transcript anchored to the newest message, a composer pinned to the bottom that never scrolls away, and every form, plan, choice, progress, result and error drawn as a polished card inside an assistant message.

## Prior art (ADR 0018)

- **Astryx itself (read with `pnpm exec astryx component ...`, Meta, MIT, already a dependency):** `ChatLayout` (message area plus a docked composer, built-in auto-scroll and the scroll-to-bottom button), `ChatMessageList` (bottom-aligned, `aria-busy` while streaming), `ChatMessage` and `ChatMessageBubble` (sender alignment, avatar, name), `ChatComposer` (auto-growing input, Enter sends, Shift+Enter newline, Stop button via `isStopShown`), `ChatLayoutScrollButton`. This covers everything an outside library would, so **no new dependency**.
- **Considered and not adopted:** `use-stick-to-bottom` (MIT, about 1 kB), `react-virtuoso` `followOutput` (MIT), `assistant-ui` (MIT, large, brings its own runtime and state model), shadcn `ai-elements` (Apache-2.0, Tailwind, copy-in components). Each duplicates what Astryx already ships and would add a second design language. Registry text was not fetched; this is a decision from knowing their scope, not a measured comparison.
- **MCP-UI / MCP Apps SDK:** deliberately not used (owner directive). Cards are our own typed blocks (`src/shared/blocks.ts`, Zod), rendered by React components in the same process, so there is no iframe, no postMessage bridge and no second schema.

## Owner wording and interpretation

The owner asked to "reverse scrolling so the newest shows first, the way chat normally works". Implemented as the standard chat convention: the oldest message at the top, the **newest at the bottom**, and the view **anchored to the newest** (opening a chat lands on the latest message; new messages keep it there unless the user scrolled up; a "jump to latest" button appears when scrolled up). The list order is not reversed. Recorded in `docs/DECISIONS-FOR-REVIEW.md`.

## Acceptance criteria

- [x] The page is header (fixed, `PageHeader`), transcript (the only scrolling area), composer (pinned at the bottom of the main area, above the status bar). Works at 1000x500.
- [x] Opening a chat shows the latest message; a new block keeps the view pinned to the bottom unless the user scrolled up; a jump-to-latest button appears when scrolled up and returns to the bottom.
- [x] Composer: auto-growing, Enter sends, Shift+Enter newline, Send becomes Stop while the agent is working (Stop runs the same cancel as before), disabled while the chat is not yet open. A pasted design brief still shows the apply chip. There is no attach affordance (none exists today).
- [x] User text is a right-aligned bubble; agent text is a left message with the Claude avatar and name. Block order, text content and send payloads are unchanged. Timestamps are not shown: blocks carry none and none are invented.
- [x] Working indicator ("Claude is working") sits at the end of the transcript while a turn runs; empty, load-failure and loading use the shared state components.
- [x] Cards (one shared `CardShell`: eyebrow, title, grouped body, inline primary action): start brief form (fields grouped, "Start planning" inline), plan (numbered steps, Approve / Request changes), choices, progress (bar, Cancel / Retry), result (preview, checks, Approve final / Request changes), error (Retry), research notice, navigation, version note.
- [x] Once a form, plan, choices or result is submitted or decided, it collapses to a compact read-only summary (label and value rows, a status badge) instead of a disabled form. Locked fields stay locked.
- [x] Pure helpers are unit-tested: submitted-form summary, choice summary, decision labels, composer state.
- [x] Verified in the running app (CDP, real data folder, dark theme): new YouTube generation (pending form card), existing generations (sent brief, approved plan, render, draft), 1000x500 window, jump-to-latest returns to the bottom (distance 0), composer pinned while the transcript scrolls. Not verified: a real Claude turn (none was spent), Stop mid-turn, the light theme, narrow phone-like widths.

## Design

- **UI:** `ChatPage` lays out header + `ChatTranscript` (Astryx `ChatLayout`, `ChatMessageList`, `ChatMessage`) with `ChatComposerBar` (`ChatComposer`) as the layout's composer. `blocks/AgentMessage` wraps a block in an assistant `ChatMessage`; `blocks/CardShell` is the shared card frame.
- **Logic:** `lib/chat-view.ts` (pure): summaries of submitted blocks, composer state.
- **IPC / data:** none. `blocks.ts` is unchanged (every card needs only fields that already exist).

## Streaming (owner addition) and web research row

- **Renderer side only.** `src/shared/blocks-stream.ts` defines additive Zod shapes kept apart from `blocks.ts`: `thinking` (`text`, `isDone`), `tool` (`name`, `input`, `result`, `state` running/done/failed), and events `stream-block`, `delta` (append text to a block, creating an agent text block when new) and `stream-patch`. `lib/chat-stream.ts` folds them and ignores unknown event types or other generations; `lib/use-chat.ts` queues every event and applies them once per animation frame, joining runs of deltas (`coalesceDeltas`).
- Agent text renders through Astryx `Markdown` with `isStreaming` (incremental parse, fade-in); it holds back the last chunk until the turn ends. Thinking is open while streaming and collapses to one line when `isDone`; tools are compact rows with Running / Done / Failed and expandable input and result. The "Claude is working" line shows only while nothing live is on screen.
- **Merge note for the harness worker:** the researcher's proposal (`docs` scratch 024, section 5.3) uses a `tool-call` block, a `streaming` flag and full-text patches instead. Map them onto these shapes or replace `blocks-stream.ts`; the reducer, components and tests are small. The contract's `chat:event` schema must also accept the new event types (not changed here, since `src/shared/ipc` and main belong to the harness worker).
- Verified with a dev-only replay (`mw-chat-replay` window event, stripped from production builds by `import.meta.env.DEV`) driven over CDP: thinking streamed, tool Running then Done, markdown list streamed and completed. No real streamed turn was run.
- **Web research** is a collapsed "Searched the web · N sources" row; the sources open on demand as left-aligned title plus site, a title that only repeats the site is dropped.
- **Form card** can show prefilled values with a "from ..." hint and an "Answered in chat" summary when the blocks carry `valueSources` / `answeredInChat` (typed locally in `chat-view.ts`, absent today). It is never blocking: the composer stays usable and says so on the card. A user message that Claude has not answered yet shows "Sent". Queuing a message during a turn is not built: the composer blocks sending while Claude works.

## Out of scope

- Attachments, message editing, timestamps (no stored time per block), regenerate, streaming text tokens (the agent sends whole blocks).
- Virtualising very long chats.

## Tasks

- [x] spec and decision record
- [x] `chat-view` helpers with tests
- [x] chat layout: pinned composer, anchored transcript, message wrappers
- [x] `CardShell`, form and choices cards with submitted summaries
- [x] plan, progress, result, error, research and note cards
- [x] verify in the app, mark done

## Open questions

- None.
