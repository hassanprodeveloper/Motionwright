---
id: 019
title: App shell polish (logo, status bar, page header, consistent states)
status: done # draft | approved | in-progress | done
---

## Goal

The app looks finished: a real Motionwright logo in the sidebar, one bottom status bar that holds everything about Claude (connectivity, plan, limits, refresh), one `PageHeader` (title left, actions right) on every page, and the same empty, loading, error and generating states everywhere.

## Prior art

- Reuse before build (ADR 0018). Searched GitHub for "electron status bar react" style footers and shared empty/error components: every hit was a design-system-specific component (shadcn, MUI, Chakra). Astryx already ships `EmptyState`, `Skeleton`, `Spinner`, `Banner`, `ProgressBar`, `Button` (`isLoading`), so the shared components below are thin wrappers (fixed copy, one place), not new UI kits. Licence: Astryx is already a dependency; nothing new is added.
- Orca's bottom toolbar and VS Code's status bar are the visual model (thin footer, small text, items left and right). No code taken.
- Claude limits: see "Facts checked". Nothing taken from third-party usage trackers (they read private credential files, which ADR 0004 forbids).

## Facts checked (2026-12-09, real CLI 2.x, signed in on a Max plan)

- `claude auth status` (JSON) returns `subscriptionType` (e.g. `max`) and `planTier` (e.g. `max_5x`) next to `loggedIn`. The app already parses `loggedIn`; it will now also keep `plan`. Email and org are never kept.
- `claude --help` has no usage or limits command. There is no CLI call that reports limits on demand.
- With `--output-format stream-json --verbose` the CLI emits a `rate_limit_event` line per turn: `rate_limit_info.unifiedWindows.five_hour` and `.seven_day`, each with `utilization` (0 to 1 fraction), `resetsAt` (unix seconds) and `status`. The app already runs that mode, and until now dropped the line.
- So limits are known only after a chat turn has run in this session; before that the bar says so honestly. The refresh button re-runs the existing status check (and therefore the plan); it cannot fetch limits, and running a paid prompt just to read them is not done.

## User stories

- As a user, I see the Motionwright logo and name at the top of the sidebar.
- As a user, I see at a glance whether Claude is ready, my plan, and how much of my 5-hour and weekly allowance is used, in one footer.
- As a user, I find page actions in the same place (right of the title) on every page.
- As a user, an empty list, a failed load or a running job always shows a clear message, and a failed load has Retry.

## Acceptance criteria

- [x] Sidebar header shows an inline SVG mark plus the wordmark "Motionwright", coloured by theme tokens (no stray dots).
- [x] A status bar spans the full window width at the bottom; the page header no longer shows Claude status.
- [x] Status bar shows Claude state (ready, not signed in, not installed, needs update/repair, checking), the plan when known, 5-hour and 7-day usage with reset time when a limit event was seen, otherwise "Limits not available until your first chat message", and a refresh button with a spinner while checking.
- [x] The finding about limits is recorded in `docs/DECISIONS-FOR-REVIEW.md`.
- [x] `PageHeader` (title left, actions right) is used on Home, Gallery, Collections, collection page, Library, Brand kits, brand session, Storage, Setup, Settings, Chat and the gallery detail.
- [x] `EmptyState`, `ErrorState` (with Retry), `LoadingState`, `GeneratingState` exist and are used for lists, drawers, version history, render queue and module downloads.
- [x] Gallery shows an empty message when it has no items.
- [x] A failed IPC load shows `ErrorState` with Retry, never a blank page.
- [x] Verified in the real app with screenshots of every page, one empty state and one error state.

## Design

- **UI:** `components/states/*`, `PageHeader`, `Logo`, `StatusBar`, `ClaudeLimits`. Astryx `EmptyState`, `Skeleton`, `Spinner`, `Banner`, `ProgressBar`, `Button`, `Badge`.
- **Logic:** `lib/screen-state.ts` (pure: loading/error/empty/ready), `lib/usage-view.ts` (pure: bar text), `lib/use-load.ts`. Main: `claude/usage.ts` keeps the latest limit event in memory.
- **IPC:** `claude:usage` (output `ClaudeUsage | null`), event `claude:usageChanged`; `ClaudeStatus` gains optional `plan`.
- **Data:** not persisted (limits are only valid for the running session).

## Out of scope

- Fetching limits on demand, dollar costs, per-model usage.

## Tasks

- [x] spec + decisions note
- [x] Usage pipeline (stream parser, service, IPC)
- [x] State components + `screen-state`
- [x] `PageHeader` on every page
- [x] Logo
- [x] Status bar and window frame
- [x] States applied across pages
- [x] Real-app verification, spec done

## Open questions

- None.

## Verification (2026-12-09, real app, real Claude CLI, CDP 9444)

- Screenshots of Home, Gallery, gallery detail, Chat, version drawer, Collections (empty), Library, Brand kits (empty), Storage, Setup, Settings in `scratchpad/shots2/`. Empty state seen live (Collections, Brand kits, and Gallery with its data folder unreadable). Error state seen live with a forced rejection of `gallery:list` (full-page ErrorState with Retry, and per-section error on Home); the forced failure was removed afterwards.
- Status bar: plan "Max 5x" came from the real CLI; refresh button showed the spinner (aria-busy) during the re-check and cleared after.
- Not verified in the running app: live limit percentages (need a chat turn; the CLI's `rate_limit_event` format was checked with a real `claude -p` run and is unit-tested), clicking Retry to recover, generating state during a real build, module download progress.
- Real stores treat unreadable folders as empty, so a genuine IPC failure could not be provoked on disk; the error path was exercised by a temporary code-level rejection.
