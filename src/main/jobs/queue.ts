import { randomUUID } from 'node:crypto'
import type { LaneLimits } from '@shared/jobs'
import type { ElementResolver, JobQueue, OutputStore } from '../harness/ports'
import { notImplemented } from '../harness/not-implemented'
import type { Clock } from './clock'
import type { DeviceInfo } from './lanes'
import type { RunnerRegistry } from './registry'
import type { JobStore } from './store'

/** A runner that ignores abort loses its lane slot after this (lead decision, spec 049). */
export const CANCEL_GRACE_MS = 10_000
/** Finished job files older than this are deleted by `recover()` at boot. */
export const PRUNE_AFTER_MS = 30 * 24 * 60 * 60 * 1000

export type JobQueueDeps = {
  store: JobStore
  runners: RunnerRegistry
  clock: Clock
  /** Read before each start; lane sizes follow `laneLimits(device())` unless `limits` is given. */
  device: () => DeviceInfo
  /** Fixed lane sizes (tests, settings override). */
  limits?: LaneLimits
  /** `<data>`; passed to runners as `dataDir`. */
  dataDir: string
  /** `<data>/sessions/<id>` for a session; passed to runners. */
  sessionDir: (sessionId: string) => string
  outputs: OutputStore
  elements: ElementResolver
  modulePath: (moduleId: string) => Promise<string | undefined>
  newId?: () => string
  /** Progress throttle window; defaults to PROGRESS_THROTTLE_MS. */
  throttleMs?: number
  /** Defaults to CANCEL_GRACE_MS (real timer; tests pass a small value). */
  cancelGraceMs?: number
}

/**
 * The kernel `JobQueue` (spec 049, ADR 0022):
 * - `enqueue` validates kind, lane and payload, enforces MAX_PENDING_JOBS_PER_SESSION, saves, then
 *   starts the job if its lane has a free worker. `position` is 0 when it started at once, else
 *   1 + the queued jobs ahead of it in the same lane. The `job` chat block is posted by
 *   `ctx.enqueue` (W2), not here.
 * - `cancel` is idempotent; a running job gets its signal aborted and is marked `cancelled` at once;
 *   its slot is freed when the runner settles or after `cancelGraceMs`, whichever is first.
 * - `retry` re-queues a failed or interrupted job as a NEW job with `retryOf`; `waitedOn` is copied.
 * - `recover` (boot): running → interrupted, prune finished files older than PRUNE_AFTER_MS, start
 *   queued jobs. `shutdown` (quit): abort running → interrupted, keep queued, start nothing.
 * - Every saved change is pushed to `onChange` listeners after it is written.
 */
export type JobQueueService = JobQueue

export const defaultNewId = (): string => randomUUID()

export function createJobQueue(deps: JobQueueDeps): JobQueueService {
  return notImplemented(`createJobQueue(${Object.keys(deps).join(',')})`)
}
