import type { Job } from '@shared/jobs'
import type { JobQueue } from '../harness/ports'
import { lanesOf } from './core'
import type { JobQueueDeps, QueueCore } from './core'
import { cancelLocked } from './cancel'
import { enqueueLocked } from './enqueue'
import { pauseAllLocked, pauseSessionLocked, releaseSessionLocked, resumeAllLocked } from './hold'
import { recover } from './recover'
import { retryLocked } from './retry'
import { createSerial } from './serial'
import { shutdown } from './shutdown'

export { CANCEL_GRACE_MS } from './core'
export type { JobQueueDeps } from './core'
export { defaultNewId } from './enqueue'
export { PRUNE_AFTER_MS } from './recover'

/**
 * The kernel `JobQueue` (spec 049, ADR 0022):
 * - `enqueue` validates kind, lane and payload, cuts `label` to 120 chars, enforces
 *   MAX_PENDING_JOBS_PER_SESSION, saves (status `running` is saved before the runner is called), then
 *   starts the job if its lane has a free worker. `position` is 0 when it started at once, else
 *   1 + the queued jobs ahead of it in the same lane. The `job` chat block is posted by
 *   `ctx.enqueue` (W2), not here.
 * - `cancel` is idempotent; a running job gets its signal aborted and is marked `cancelled` at once;
 *   its slot is freed when the runner settles or after `cancelGraceMs`, whichever is first.
 * - `retry` re-queues a failed or interrupted job as a NEW job with `retryOf`; `waitedOn` is copied.
 *   Refused when the session was deleted (`session-deleted`) or a job with `retryOf` = this id
 *   exists (`already-retried`). Posting the chat block / `waitingOn` is the IPC handler's hook.
 * - `recover` (boot): running → interrupted, prune finished files older than PRUNE_AFTER_MS, start
 *   queued jobs. `shutdown` (quit): abort running → interrupted (saved at once), keep queued, start
 *   nothing; resolves when every aborted runner settled, or after `cancelGraceMs` at the latest.
 * - A slot freed by the grace timer is not freed again when the late runner finally settles.
 * - Every saved change is pushed to `onChange` listeners after it is written.
 */
export type JobQueueService = JobQueue & {
  /** Spec 054: hold or release a chat's jobs, or the whole queue ("Pause all"). */
  pauseSession: (sessionId: string) => Promise<void>
  resumeSession: (sessionId: string) => Promise<void>
  pauseAll: () => Promise<void>
  resumeAll: () => Promise<void>
  pausedAll: () => boolean
  /**
   * Resolves once the queue has no internal work in flight: every save, slot start and listener call
   * already triggered has run, including the handling of runners that already settled. Runner
   * promises that have not settled do not count. Lets tests assert
   * "nothing else started" without sleeping; the app does not need it.
   */
  idle: () => Promise<void>
}

const byCreated = (a: Job, b: Job): number => a.createdAt.localeCompare(b.createdAt)

export function createJobQueue(deps: JobQueueDeps): JobQueueService {
  const core: QueueCore = {
    deps,
    serial: createSerial(),
    listeners: [],
    waiting: lanesOf<string[]>(() => []),
    busy: lanesOf(() => 0),
    running: new Map(),
    closed: false,
    recovered: false,
    pausedAll: false,
  }
  const { store } = deps
  return {
    enqueue: (spec) => core.serial.run(() => enqueueLocked(core, spec)),
    cancel: (jobId) => core.serial.run(() => cancelLocked(core, jobId)),
    retry: (jobId) => core.serial.run(() => retryLocked(core, jobId)),
    get: (jobId) => store.get(jobId),
    list: async (filter) => {
      const all = (await store.list()).sort(byCreated)
      return filter?.sessionId ? all.filter((j) => j.sessionId === filter.sessionId) : all
    },
    pauseSession: (id) => core.serial.run(() => pauseSessionLocked(core, id)),
    resumeSession: (id) => core.serial.run(() => releaseSessionLocked(core, id)),
    pauseAll: () => core.serial.run(() => pauseAllLocked(core)),
    resumeAll: () => core.serial.run(() => resumeAllLocked(core)),
    pausedAll: () => core.pausedAll,
    recover: () => recover(core),
    shutdown: () => shutdown(core),
    onChange: (fn) => {
      const entry = { fn }
      core.listeners.push(entry)
      return () => void (core.listeners = core.listeners.filter((l) => l !== entry))
    },
    idle: () => core.serial.idle(),
  }
}
