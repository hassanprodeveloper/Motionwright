import type { Job } from '@shared/jobs'
import type { Session } from '@shared/sessions'
import { notImplemented } from '../../harness/not-implemented'
import type { ChatLog } from '../../harness/ports'

export type JobTrackerDeps = {
  loadSession: (sessionId: string) => Promise<Session>
  /** Saves a bearings patch through W4's serialised `SessionStore.update`. */
  updateState: (sessionId: string, patch: Partial<Session['state']>) => Promise<Session>
  chat: Pick<ChatLog, 'add'>
  /** Injected for tests. */
  now?: () => number
  newId?: () => string
}

/** Records a queued job in its session (BUILD-PLAN review round 1: one owner, W2). */
export type TrackJob = (
  sessionId: string,
  job: Pick<Job, 'id' | 'lane' | 'label' | 'waitedOn'>,
) => Promise<void>

/**
 * `trackJob(sessionId, job)`: posts a `job` chat block `{ jobId, lane, label }` and, when `job.waitedOn`,
 * appends `job.id` to `state.waitingOn` (no duplicates). Used by `ctx.enqueue` and, through an injected
 * hook, by W3's `jobs:retry` handler so a retried waited job resumes the session.
 */
export function createJobTracker(deps: JobTrackerDeps): TrackJob {
  void deps
  return notImplemented('createJobTracker')
}
