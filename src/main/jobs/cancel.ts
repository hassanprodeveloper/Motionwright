import { TERMINAL_JOB_STATUSES } from '@shared/jobs'
import type { Job } from '@shared/jobs'
import { background, CANCEL_GRACE_MS, ended, persist, releaseSlot } from './core'
import type { QueueCore, RunningEntry } from './core'
import { JobQueueError } from './errors'
import { pump } from './scheduler'

export const isTerminal = (job: Job): boolean => TERMINAL_JOB_STATUSES.includes(job.status)

/**
 * Cancels a job (call inside the serial). Idempotent: a finished job comes back unchanged. A running
 * job has its signal aborted and is saved `cancelled` at once; its slot is held until the runner
 * settles or the grace time passes, whichever is first.
 */
export async function cancelLocked(core: QueueCore, jobId: string): Promise<Job> {
  const job = await core.deps.store.get(jobId)
  if (!job) throw new JobQueueError('not-found')
  if (isTerminal(job)) return job
  const waiting = core.waiting[job.lane]
  const at = waiting.indexOf(job.id)
  if (at >= 0) waiting.splice(at, 1)
  const entry = core.running.get(job.id)
  if (entry && !entry.ended) stopRunner(core, entry, true)
  return persist(core, ended(core, job, 'cancelled'))
}

/** Aborts a runner whose job ended; optionally starts the grace timer that frees its slot. */
export function stopRunner(core: QueueCore, entry: RunningEntry, withGrace: boolean): void {
  entry.ended = true
  entry.throttle?.stop()
  entry.controller.abort()
  if (!withGrace) return
  entry.clearGrace = core.deps.clock.setTimer(
    () =>
      background(core, async () => {
        if (entry.released) return
        releaseSlot(core, entry)
        await pump(core)
      }),
    core.deps.cancelGraceMs ?? CANCEL_GRACE_MS,
  )
}
