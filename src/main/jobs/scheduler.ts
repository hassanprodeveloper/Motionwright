import { JobLane } from '@shared/jobs'
import type { Job } from '@shared/jobs'
import type { QueueCore } from './core'
import { startJob } from './execute'
import { laneLimits } from './lanes'

/** Workers allowed in `lane` right now (fixed limits, else sized to the device at this moment). */
export function limitOf(core: QueueCore, lane: JobLane): number {
  const limits = core.deps.limits ?? laneLimits(core.deps.device())
  return Math.max(1, limits[lane])
}

/** Starts queued jobs, FIFO per lane, while each lane has a free worker. Call inside the serial. */
export async function pump(core: QueueCore): Promise<void> {
  if (core.pausedAll) return
  for (const lane of JobLane.options) {
    const queue = core.waiting[lane]
    while (!core.closed && core.busy[lane] < limitOf(core, lane)) {
      const id = queue.shift()
      if (id === undefined) break
      await startJob(core, id)
    }
  }
}

/** 0 when the job is running, else 1 + the queued jobs ahead of it in its lane. */
export function positionOf(core: QueueCore, job: Job): number {
  if (core.running.has(job.id)) return 0
  return core.waiting[job.lane].indexOf(job.id) + 1
}
