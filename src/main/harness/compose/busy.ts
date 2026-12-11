import { TERMINAL_JOB_STATUSES } from '@shared/jobs'
import type { Job } from '@shared/jobs'
import type { JobQueue, TurnRunner } from '../ports'

/**
 * Sync "is this session busy" for W7 (delete and rollback refuse while a turn runs or a job is queued or
 * running). The queue API is async, so this keeps the active job ids per session from `onChange`.
 */
export type Busy = {
  isBusy: (sessionId: string) => boolean
  /** Follows the queue (seeded from `list`) and the runner. Returns the unsubscribe. */
  start: (
    jobs: Pick<JobQueue, 'list' | 'onChange'>,
    turns: Pick<TurnRunner, 'isRunning'>,
  ) => () => void
}

export function createBusy(): Busy {
  const active = new Map<string, Set<string>>()
  let turns: Pick<TurnRunner, 'isRunning'> | undefined
  const track = (job: Job): void => {
    const set = active.get(job.sessionId) ?? new Set<string>()
    if (TERMINAL_JOB_STATUSES.includes(job.status)) set.delete(job.id)
    else set.add(job.id)
    if (set.size) active.set(job.sessionId, set)
    else active.delete(job.sessionId)
  }
  return {
    isBusy: (id) => (turns?.isRunning(id) ?? false) || (active.get(id)?.size ?? 0) > 0,
    start: (jobs, runner) => {
      turns = runner
      const off = jobs.onChange(track)
      void jobs.list().then((all) => all.forEach(track))
      return off
    },
  }
}
