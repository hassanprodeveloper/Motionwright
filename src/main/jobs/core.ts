import { Job } from '@shared/jobs'
import type { JobLane } from '@shared/jobs'
import type { ElementResolver, OutputStore } from '../harness/ports'
import { isoNow } from './clock'
import type { Clock } from './clock'
import type { DeviceInfo } from './lanes'
import type { RunnerRegistry } from './registry'
import type { Serial } from './serial'
import type { JobStore } from './store'
import type { ReportThrottle } from './throttle'
import type { LaneLimits } from '@shared/jobs'

/** A runner that ignores abort loses its lane slot after this (lead decision, spec 049). */
export const CANCEL_GRACE_MS = 10_000
const ERROR_MAX = 2000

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
  /** False once the session was deleted; `retry` refuses then (`session-deleted`). */
  sessionExists: (sessionId: string) => Promise<boolean>
  newId?: () => string
  /** Progress throttle window; defaults to PROGRESS_THROTTLE_MS. */
  throttleMs?: number
  /** Defaults to CANCEL_GRACE_MS; timed with `clock.setTimer` (tests advance a fake clock). */
  cancelGraceMs?: number
  /** Spec 054: re-queue interrupted resumable jobs at boot and keep paused sessions' jobs held. */
  recovery?: {
    /** `continueAfterBreak`; read at boot. */
    enabled: () => boolean
    /** Called after a re-queue so the session's `waitingOn` can swap the id (AC-14). */
    onRequeued?: (old: Job, next: Job) => Promise<void> | void
    isSessionPaused?: (sessionId: string) => Promise<boolean>
  }
}

/** A job whose runner was called and has not settled yet. */
export type RunningEntry = {
  id: string
  lane: JobLane
  controller: AbortController
  throttle?: ReportThrottle
  /** The job reached a final status (cancelled, interrupted): later outcomes are ignored. */
  ended: boolean
  /** The lane slot was given back (on settle, or by the grace timer). */
  released: boolean
  /** A pause was asked for; `ctx.pauseRequested()` reads this (spec 054). */
  pauseRequested?: boolean
  /** Resolves when the runner settles, however it settles. */
  settled: Promise<void>
  clearGrace?: () => void
}

/** Shared internal state of one queue; every mutation happens inside `serial.run`. */
export type QueueCore = {
  deps: JobQueueDeps
  serial: Serial
  listeners: { fn: (job: Job) => void }[]
  waiting: Record<JobLane, string[]>
  busy: Record<JobLane, number>
  running: Map<string, RunningEntry>
  closed: boolean
  recovered: boolean
  /** "Pause all": nothing new starts while true (spec 054 AC-26). */
  pausedAll: boolean
}

export const lanesOf = <T>(make: () => T): Record<JobLane, T> => ({
  render: make(),
  still: make(),
  audio: make(),
  model: make(),
})

/** Validates, saves, then pushes the change to every listener. */
export async function persist(core: QueueCore, job: Job): Promise<Job> {
  const valid = Job.parse(job)
  await core.deps.store.save(valid)
  for (const l of [...core.listeners]) {
    try {
      l.fn(valid)
    } catch (e) {
      console.error('[jobs] onChange listener failed', e)
    }
  }
  return valid
}

/** Runs `fn` inside the serial without a caller to report to; failures are logged. */
export function background(core: QueueCore, fn: () => Promise<void>): void {
  core.serial.run(fn).catch((e: unknown) => console.error('[jobs]', e))
}

/** The job in a final status with `endedAt` and an optional error (cut to 2000 chars). */
export const ended = (core: QueueCore, job: Job, status: Job['status'], error?: string): Job => ({
  ...job,
  status,
  endedAt: isoNow(core.deps.clock),
  ...(error === undefined ? {} : { error: error.slice(0, ERROR_MAX) }),
})

export const messageOf = (e: unknown): string => (e instanceof Error ? e.message : String(e))

/** Gives the lane slot back once. */
export function releaseSlot(core: QueueCore, entry: RunningEntry): void {
  if (entry.released) return
  entry.released = true
  core.busy[entry.lane] -= 1
}
