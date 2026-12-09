---
id: 037
title: Activity console (incident-console template)
status: in-progress # draft | approved | in-progress | done
---

## Goal

One page, "Activity" in the rail, lists renders and agent turns across all generations with a detail pane (steps, error text), filters, and the actions that already exist: Cancel, Retry, Fix with agent, Open generation.

## Prior art

- Template `incident-console` (Astryx 0.7.19 page templates, MIT, Meta Platforms; ADR 0018). Taken: header with title, count and `SegmentedControl` status filter; list grouped by status with `StatusDot` rows (`List` density compact, `Timestamp`); resizable inspector `LayoutPanel` with `MetadataList` and a step timeline; `BottomSheet` on narrow windows; `EmptyState`. Not taken: `PowerSearch` (two filters are enough), `@heroicons/react` (core `Icon`), the demo toasts and fixtures.

## What is and is not recorded

There is no render queue or job table. Everything is derived read-only from each generation's saved `chat.ndjson` (new additive channel `activity:list`):

- Recorded: every render as a `progress` block (stage draft or final, still export via `media`, state, label, start time `at`), its end time (the next result or error block), error text, and the tool calls inside it; every finished agent turn as a `turn` block (start, end, state done, stopped, failed).
- Not recorded: a turn that is still running has no block until it ends (it shows through the open chat only); old chats made before block timestamps have no start time and show "unknown"; voiceover refresh writes no progress block of its own, so it appears only as the render it triggers.
- The list is refreshed on every `chat:event`, so live renders update without polling.

## Acceptance criteria

- [ ] `activity:list` has Zod input and output and tests for the derivation (render states, durations, agent turns, missing timestamps, newest first, cap).
- [ ] Rail has an Activity item (one row in `nav-view`) and the page lists runs from all generations with generation title, kind, stage, status dot, progress, started, duration.
- [ ] Status filter (All, Active, Done, Failed) and kind filter (All, Renders, Agent work); counts in the header; `EmptyState` when nothing matches; loading and error via shared states.
- [ ] Detail pane (inspector; bottom sheet on narrow windows) with facts, error text and the step timeline.
- [ ] Actions: Cancel (`render:cancel`) on active renders, Retry (`render:retry`) on the newest stopped render of a generation, Fix with agent (`chat:send` with the error, then opens the chat) on failed renders, Open generation.
- [ ] Verified in the real app with existing generations, short window and narrow window.

## Design

`shared/activity.ts` (Zod), `main/activity/derive.ts` (pure) and `service.ts` (scan), `shared/ipc/contract-activity.ts`, handler `handlers/activity.ts`. Renderer: `lib/runs-view.ts` (filters, labels), `lib/use-activity.ts`, `components/activity/*`.
