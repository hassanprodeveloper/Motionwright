import type { ActivityRun } from '@shared/assets/activity'
import type { ChatBlock } from '@shared/chat-blocks'
import type { Job } from '@shared/jobs'
import { todo } from '../pending'

export type SessionLog = { id: string; title: string; blocks: readonly ChatBlock[] }

/**
 * Turn runs of one session: each `turn` block closes a run whose steps are the `tool-call` blocks (label,
 * detail, state, ms) and `error` blocks since the previous turn block, at most ACTIVITY_STEP_MAX. Status:
 * done → done, stopped → stopped, failed → failed (error = the last error block's message). Tool calls after
 * the last turn block make one `running` run (a turn in progress).
 */
export const turnRuns = (log: SessionLog): ActivityRun[] => todo('turnRuns', log)

/** One run per job: label, lane, status, progress, step as the only step, error; times from ISO stamps. */
export const jobRun = (job: Job, sessionTitle: string | undefined): ActivityRun =>
  todo('jobRun', job, sessionTitle)

/** All runs, newest `startedAt` first (runs without a time last), at most ACTIVITY_LIMIT. */
export const mergeRuns = (runs: readonly ActivityRun[]): ActivityRun[] => todo('mergeRuns', runs)

export type ActivityDeps = {
  /** Sessions with their chat blocks (W4 reads chat.ndjson). */
  logs: (sessionId?: string) => Promise<SessionLog[]>
  /** W3 `JobQueue.list`. */
  jobs: (filter?: { sessionId?: string }) => Promise<Job[]>
}

/** Behind `activity:list`. */
export function createActivityService(deps: ActivityDeps) {
  return {
    list: (filter: { sessionId?: string }): Promise<ActivityRun[]> =>
      todo('ActivityService.list', deps, filter),
  }
}
