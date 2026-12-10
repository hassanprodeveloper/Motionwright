# 0022. Global job queue and auto-resume

Status: Accepted · Date: 2026-12-11 · Research: `docs/research/harness-apps-and-media.md`, `harness-engineering-guidance.md`

## Context

Renders, stills, voiceover and music take seconds to minutes; an HTTP MCP call that stays quiet fails after ~5 minutes, and long calls block a turn. Several sessions may start heavy work at once on machines of very different power.

## Decision

1. **Long work is a job.** A tool that starts heavy work enqueues a job and returns `{ jobId, position }` at once. The agent ends its turn.
2. **One global queue with lanes**: `render`, `still`, `audio`, `model` (future paid APIs). Each lane has a worker count sized to the device (`os.availableParallelism()`, free memory); `render` stays at 1.
3. **Jobs persist** in `<data>/jobs/<id>.json`. On boot, jobs that were running become `interrupted`; queued jobs stay queued; remote jobs (future) are re-polled.
4. **Auto-resume:** when a job the agent is waiting on ends, the harness starts a new turn in that session with a `<background-result>` message carrying a small summary (status, output handles, preview). Jobs nobody waits on mark the session `needs-you`.
5. **Per-session cap** of pending jobs (default 5). Cancel stops the process and marks the job `cancelled`.
6. **Queue UI:** a bottom-bar button opens a sheet listing every job with session, lane, step label, progress and status.

## Consequences

- No tool call blocks a turn for minutes; MCP time-outs stop mattering.
- Auto-resume costs one extra turn per finished job the agent waits on.
- The old single render queue is replaced; its process handling is reused.
