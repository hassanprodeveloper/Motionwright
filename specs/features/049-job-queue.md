---
id: 049
title: Job queue and queue sheet (W3 Jobs)
status: draft
---

## Goal

Heavy work (renders, still exports, voiceover, music) runs as jobs in one global, persisted queue with lanes sized to the machine. The user sees every job in a queue sheet, and the agent never blocks a turn waiting (PRD R5, ADR 0022).

## User stories

- As a creator, I want to start a render in one chat and an export in another and see both progress in one place, so I know what is happening.
- As a creator, I want to cancel a job or retry one that failed, so a mistake does not cost a whole session.
- As a creator on a small laptop, I want the app to run few jobs at once, so the machine stays usable.
- As the agent, I want `enqueue` to return `{ jobId, position }` at once and the session to resume on its own, so I never poll.

## Acceptance criteria

Tests are named after these ids (`*.pending.test.ts(x)` in the folders listed under Design).

**Queue (main, `src/main/jobs/`)**
- [ ] AC-1 `enqueue` saves a `queued` job at `<data>/jobs/<id>.json` (new uuid, `createdAt` from the clock, spec fields copied, `label` cut to 120 chars) through a temp file + rename, and returns `{ job, position }`.
- [ ] AC-2 `enqueue` refuses an unknown kind (`unknown-kind`), a lane that differs from the runner's (`lane-mismatch`) and a payload that fails `runner.payload` (`invalid-payload`) with `JobQueueError`; nothing is saved.
- [ ] AC-3 A session with `MAX_PENDING_JOBS_PER_SESSION` (5) queued or running jobs gets `pending-cap` with a message naming the limit and saying to wait or cancel. Other sessions and finished jobs do not count.
- [ ] AC-4 Each lane is FIFO and never runs more than its limit. `position` is 0 when the job started at once, else 1 + the queued jobs ahead of it in its lane.
- [ ] AC-5 Lanes are independent: a busy `render` lane never delays `still` or `audio`.
- [ ] AC-6 `laneLimits(device)` is pure: `render` always 1; `still` = clamp(floor(cpus/4), 1, 3); `audio` = clamp(floor(cpus/4), 1, 2); both 1 when free memory < 2 GB or total < 8 GB; `model` = 2; never 0; fits `LaneLimits`. Examples: low-end (4 cpus, 8 GB, 1.5 GB free) 1/1/1/2; mid (8, 16, 6) 1/2/2/2; high-end (16, 64, 24) 1/3/2/2.
- [ ] AC-7 Without fixed `limits`, the queue reads `laneLimits(device())` before each start; a lower limit never aborts running jobs.
- [ ] AC-8 A started job is saved `running` with `startedAt` before the runner is called; the runner gets the payload parsed by `runner.payload` (defaults applied), `job`, an unaborted `signal`, `sessionDir(sessionId)`, `dataDir`, and the queue's own `outputs`, `elements` and `modulePath`.
- [ ] AC-9 Success saves `done` with `result { summary, handles }`, `progress` 1, `endedAt`, no `step`, no `error`.
- [ ] AC-10 A throwing runner gives `failed` with its message (cut to 2000 chars); an invalid result gives `failed`; the lane then starts its next job.
- [ ] AC-11 A saved payload that no longer fits `runner.payload` at start (app updated) fails with an error about the input; the runner is not called.
- [ ] AC-12 Cancelling a queued job saves `cancelled` with `endedAt`; it never runs.
- [ ] AC-13 Cancelling a running job aborts the runner's signal and saves `cancelled` at once. A result or error the runner returns afterwards is ignored. The lane slot is freed when the runner settles, or after the grace time (AC-34), whichever is first.
- [ ] AC-14 Cancel is idempotent: a finished job (any terminal status) comes back unchanged with no change event; a second cancel of a cancelled job pushes nothing. An unknown id throws `not-found`.
- [ ] AC-15 Reports: a new step passes at once (with the latest progress); progress-only reports pass at most once per 250 ms per job, the window counting from the last report that passed (fake clock); progress clamped to 0..1, NaN ignored, step cut to 120 chars; reports after the job ended are ignored. Passed reports are saved and pushed.
- [ ] AC-16 `onChange` listeners get every saved change in order (queued → running → done), after it is written and before the next write (a listener reading the file synchronously sees that change). Unsubscribe works. A throwing listener breaks neither the queue nor other listeners.
- [ ] AC-17 `recover()` (once at boot): `running` → `interrupted` with `endedAt` and an "app closed" error; queued jobs start in `createdAt` order; queued jobs of an unknown kind → `failed`; corrupt files skipped; finished files older than 30 days pruned (AC-35); a second call does nothing.
- [ ] AC-18 `retry(jobId)` on a `failed` or `interrupted` job enqueues and returns a NEW job (new id, `retryOf` = old id) with the same session, lane, kind, payload, label and `waitedOn` (so a waited-on job resumes the session again); the old job is unchanged. Other statuses, including `cancelled` → `not-retryable`; unknown id → `not-found`; a deleted session (injected `sessionExists`) → `session-deleted`; a job that already has a retry (`retryOf` points at it) → `already-retried`. The pending cap applies.
- [ ] AC-19 `list()` is oldest first; `list({ sessionId })` filters; `get` returns `undefined` for an unknown id.
- [ ] AC-20 `shutdown()` (app quit) aborts running jobs and saves them `interrupted` at once, starts nothing more, and later `enqueue` throws `closed`. Queued jobs stay queued for the next boot. It resolves when every aborted runner has settled, or after `cancelGraceMs` (10 s) at the latest, so quit never hangs on a stuck process.
- [ ] AC-21 Store: one JSON file per job, temp file + rename, `save` validates with `Job`, `get` of a missing id is `undefined`, `list` skips corrupt and `.tmp` files and works before the folder exists; `remove` deletes a file (missing is fine).
- [ ] AC-22 Runner registry: lookup by kind, list of kinds, throws (naming the kind) on duplicates.
- [ ] AC-23 `readDeviceInfo()` uses `os.availableParallelism()` (never `os.cpus().length`), `os.totalmem()`, `os.freemem()` (tested with a mocked `node:os`).
- [ ] AC-34 A runner that ignores abort loses its lane slot after `cancelGraceMs` (default 10 s); the job stays `cancelled` and the next job in the lane starts. When the late runner settles later, the slot is not freed a second time.
- [ ] AC-35 `recover()` deletes `done`/`failed`/`cancelled`/`interrupted` job files whose `endedAt` is older than 30 days (by the clock); recent and unfinished jobs are kept.

**IPC**
- [ ] AC-24 `contract-jobs.ts` has exactly `jobs:list`, `jobs:get`, `jobs:cancel`, `jobs:retry` with Zod in/out; job ids are uuids; outputs use kernel `JobSummary` (Job without `payload`); `jobs:retry` returns the new job.
- [ ] AC-25 `jobsHandlers({ queue, afterRetry })` in `src/main/ipc/harness/handlers/jobs.ts` maps each channel to the queue and strips `payload`; `jobs:get` of an unknown id is `null`; after a successful `jobs:retry` it calls `afterRetry(newJob)` (Phase 2 adapter: `afterRetry: (j) => trackJob(j.sessionId, j)`), so a sheet retry of a waited-on job resumes the session. A refused retry (`not-retryable`, `already-retried`, …) rejects and never calls the hook. If the hook throws after the job was enqueued, `jobs:retry` still returns the new job, logs the error through the injected `log`, and does not cancel the job.

**Pack `jobs` (`src/main/tools/packs/jobs/`)**
- [ ] AC-26 `pack` has a valid free-tier manifest, tools `jobs_status` (core) and `jobs_cancel` (not core), both `risk: local` with a `label`, valid manifests and Zod inputs, no runners, and a skill that says not to poll and names both tools.
- [ ] AC-27 `jobs_status` (via `ctx.jobs`) lists only the calling session's jobs (active first, then newest finished, at most 10 job lines plus one optional header line; "No jobs in this chat." when empty), each line with status, step, percent or jobs ahead, and error. With `jobId` it returns that job with its result handles. An unknown job or another chat's job → `error` with a `fix` naming `jobs_status`.
- [ ] AC-28 `jobs_cancel` cancels a queued or running job of the calling session and says so; a finished job → `ok` saying it already ended; unknown or another chat's job → `error`, nothing cancelled.

**Renderer (`lib/jobs/`, `components/jobs/`)**
- [ ] AC-29 `orderJobs`: running (earliest start first), then queued (oldest first), then finished newest `endedAt` first, at most 20. `jobsAhead` counts running + earlier queued jobs in the same lane only.
- [ ] AC-30 Status words: Waiting, Running, Done, Failed, Cancelled, "Stopped when the app closed". Tones: failed error, interrupted warning, running info, done success, queued and cancelled neutral. "Waiting for 1 job ahead" / "Waiting for N jobs ahead" / "Starting soon". Percent rounded to whole numbers.
- [ ] AC-31 `jobRows`: session title (or "Deleted chat"), label, detail (step or "Starting"; waiting text; error; result summary), percent only while running, Cancel for queued/running, Retry for failed/interrupted only when the session still exists (title known) and no listed job has `retryOf` = this id.
- [ ] AC-32 `QueueButtonView` (inside `QueueButton({ onOpenSession })`, W4's bottom-bar slot) shows "Queue" / "1 running · 2 waiting" / "2 waiting", and a red "N failed" badge counting `failed` and `interrupted` jobs (an interrupted job counts as a failure) that ended after `seenAt`.
- [ ] AC-33 `QueueList` renders one row per job with the session title (a button that calls `onOpenSession`), label, status, detail, a progress bar while running, Cancel/Retry buttons, and "No jobs yet" when empty. `QueueSheet` wraps it in an Astryx `Drawer`.
- [ ] AC-36 `chipView(label, job)` and `JobChipView` (inside `JobChip({ jobId, label })`, rendered by W4's ChatBlockView for `job` blocks): block label and "Loading" before the job is known; then the job label, status badge, step (running; "Starting" before the first step) or error (failed or interrupted), and a progress bar while running.

## Design

- **UI:** `components/jobs/QueueButton.tsx` (`{ onOpenSession }`, W4's bottom-bar slot; owns open state, calls `useQueue`), `QueueButtonView.tsx` (presentational), `JobChip.tsx` (`{ jobId, label }`, calls `useJob`) + `JobChipView.tsx`, `QueueSheet.tsx` (Astryx `Drawer` + `DrawerHeader`), `QueueList.tsx` (`Stack`, `EmptyState`), `QueueRow.tsx` (`Text`, `Badge`, `ProgressBar`, `Button`). View-models are pure functions in `lib/jobs/{words,order,rows,counts,chip}.ts`. Hooks `useQueue()` (jobs, session titles from `sessions:list`, `seenAt`, cancel, retry) and `useJob(id)` in `lib/jobs/use-queue.ts` use W4's `invokeHarness`/`onHarnessEvent`.
- **Logic:** `src/main/jobs/`
  - `queue.ts` `createJobQueue(deps): JobQueue` (kernel v2 port incl. `retry`, `shutdown`). Deps: `store`, `runners`, `clock` (`now` + `setTimer`, faked in tests), `device()`, optional `limits`, `dataDir`, `sessionDir()`, `outputs`, `elements`, `modulePath`, `sessionExists()` (retry refusal), `newId`, `throttleMs`, `cancelGraceMs` (10 s, timed with `clock.setTimer`). Returns `JobQueueService` = `JobQueue` + `idle()` (resolves when no internal work is in flight; tests use it instead of sleeps). Constants `CANCEL_GRACE_MS`, `PRUNE_AFTER_MS` (30 days). Builders may split internals (`lane-scheduler.ts`: FIFO + slots; `execute.ts`: validate payload, run, map outcome) to keep files < 150 lines.
  - `store.ts` JSON file per job; `registry.ts` kind → runner; `lanes.ts` `laneLimits` + `readDeviceInfo`; `throttle.ts` report coalescing; `clock.ts`; `errors.ts` `JobQueueError` codes. Handlers: `src/main/ipc/harness/handlers/jobs.ts` (`jobsHandlers({ queue, afterRetry, log })`).
  - Process lessons kept from the old queues: abort through `AbortSignal`, a result after abort counts as cancelled, the slot is held until the runner settles, a runner that throws becomes `failed` (never crashes the queue). Escalating kill (signal → `kill-tree.ts`) stays in each runner's process code (W5/W6).
  - Retry makes a new job id with `retryOf`: job records are immutable once terminal, and ids already sit in `session.state.waitingOn` and in sent `<background-result>` messages.
  - Not here: the `job` chat block and `state.waitingOn` are written by W2's `trackJob` (used by `ctx.enqueue` and by the `jobs:retry` handler's `afterRetry` hook).
  - Auto-resume (W1) subscribes to `queue.onChange` only after `queue.recover()`, so jobs interrupted by a restart do not resume a session; W1 sets those sessions `needs-you` + unread. On quit, W1 stops auto-resume before `queue.shutdown()`, so the `interrupted` changes it pushes never start turns.
  - `queue.onChange → EventBus.jobChanged` (push to the renderer) is wired by W4 in Phase 2.
- **IPC:** `src/shared/ipc/harness/contract-jobs.ts`: `jobs:list {sessionId?} → JobSummary[]`, `jobs:get {jobId} → JobSummary | null`, `jobs:cancel {jobId} → JobSummary`, `jobs:retry {jobId} → JobSummary`. Push event `jobs:changed` exists in kernel `events.ts`.
- **Data:** `<data>/jobs/<id>.json`, schemas `Job`, `JobSummary` (kernel `src/shared/jobs.ts`).
- **Pack:** `src/main/tools/packs/jobs/` exports `pack`: `jobs_status` (core, `status.ts`), `jobs_cancel` (`cancel.ts`); agent text from `format.ts` (`describeJob(job, ahead?)` one line per job, `statusSummary(sessionJobs, all)` the list with `STATUS_LIST_MAX` = 10 job lines); skill in `skill.ts`; queue access through kernel `ctx.jobs`; tools built with kernel `defineTool`.

## Prior art

From `docs/research/harness-apps-and-media.md` ("Queues" and "Sizing workers"): p-queue (MIT), fastq (ISC), liteque (MIT, SQLite), BullMQ/graphile-worker (need Redis/Postgres). Choice: **hand-rolled lanes (~100 lines)** growing the existing `src/main/render/queue.ts` pattern, no new dependency. We need persistence, per-session caps, cancel-with-slot-held and recovery, which p-queue does not give; its concurrency control alone is a few lines. Ideas taken: artokun/comfyui-mcp (MIT) non-blocking enqueue + completion injection and "never poll"; Replicate/fal status vocabularies; HyperFrames `--workers auto` (why render = 1).

## Out of scope

- Auto-resume of sessions (W1), placing `QueueButton` in the bottom bar and `JobChip` in ChatBlockView (W4), job runners themselves (W5/W6 packs).
- Remote (paid) job re-polling, provider rate limits, priorities, reordering.
- Posting the `job` chat block (W2's `ctx.enqueue`).
- OS notifications for finished jobs.

## Old files (deleted in Phase 0, not by W3)

- `src/main/render/queue.ts`, `src/main/render/queue.test.ts`, `src/main/still/queue.ts`, `src/main/still/queue.test.ts`. Phase 0 deletes them with all old code; Phase 1 ports their process lessons from `git show main:<path>`.

## Tasks

Each task = one Conventional Commit and turns only its own test files green (renamed `*.pending.test.*` → `*.test.*`). Order matters: each task's tests use only what earlier tasks built.
1. [ ] `feat(jobs): lane limits and device info` (AC-6, AC-23) — `lanes`, `device`
2. [ ] `feat(jobs): job store with atomic writes` (AC-21) — `store`
3. [ ] `feat(jobs): runner registry and report throttle` (AC-22, AC-15 unit) — `registry`, `throttle`
4. [ ] `feat(jobs): enqueue and lane scheduler` (AC-1, AC-2, AC-4, AC-5, AC-7, AC-19) — `queue-enqueue`, `queue-lanes`. Includes `idle()` and plain `onChange` registration (`setupQueue` subscribes), starting a runner and freeing its slot when it settles.
5. [ ] `feat(jobs): job execution, results and failures` (AC-8, AC-9, AC-10) — `queue-run`
6. [ ] `feat(jobs): change events` (AC-16: order, saved-before-push, unsubscribe, throwing listener) — `queue-events`
7. [ ] `feat(jobs): throttled runner reports reach the job` (AC-15 queue) — `queue-reports`
8. [ ] `feat(jobs): cancel, grace and pending cap` (AC-12, AC-13, AC-14, AC-34, AC-3) — `queue-cancel`, `queue-grace`, `queue-cap`
9. [ ] `feat(jobs): shutdown` (AC-20) — `queue-shutdown`
10. [ ] `feat(jobs): recover and prune at boot` (AC-17, AC-35, AC-11) — `queue-recover`
11. [ ] `feat(jobs): retry with retryOf and refusals` (AC-18) — `queue-retry`
12. [ ] `feat(jobs): jobs IPC handlers with afterRetry hook` (AC-25) — `ipc`; AC-24 already green in `contract-jobs.test.ts`
13. [ ] `feat(jobs): jobs pack status and cancel tools` (AC-27, AC-28) — `packs/jobs/tools`; AC-26 already green in `pack.test.ts`
14. [ ] `feat(jobs): queue and chip view-models` (AC-29 to AC-33, AC-36) — `lib/jobs/{view,counts,chip}`, `components/jobs/{Queue,JobChip}` (the view components already exist; AC-33's click test is already green in `QueueRow.test.tsx`)
15. [ ] `feat(jobs): live queue hooks` — `useQueue`, `useJob` on W4's `invokeHarness`/`onHarnessEvent`; remove `lib/jobs/stub.ts`
16. [ ] Phase 2 (W3): `feat(jobs): boot the queue` — in `src/main/index.ts` create the queue (`sessionExists` from W4's session store, `systemClock`, `readDeviceInfo`), call `recover()` before W1 subscribes auto-resume, call `shutdown()` on quit after W1 stops auto-resume, and pass the queue to W2's tool context as `ctx.jobs`.
17. [ ] Phase 2 (W4): compose `jobsHandlers({ queue, afterRetry: (j) => trackJob(j.sessionId, j), log })` into `register.ts`, and wire `queue.onChange → EventBus.jobChanged` in `src/main/index.ts`.

## Kernel change requests

All resolved by kernel v2 (BUILD-PLAN "Kernel v2 and lead decisions"): `JobQueue.retry/shutdown`, `ToolContext.jobs`, `defineTool` in `tools/types.ts`, `JobSummary` + `JobEvent` in `shared/jobs.ts`, `Job.retryOf`, `ToolManifest.label`. Local workarounds removed. No open requests.

## Open questions

Resolved by the lead: retry = new id with `retryOf`; cancelled jobs not retryable; 10 s cancel grace; prune finished files older than 30 days at boot; a sheet retry resumes the session if the original was waited on.
- `model` lane size (2) is a placeholder until paid packs define per-provider limits.
