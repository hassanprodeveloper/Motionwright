import type { Job } from '@shared/jobs'
import type { Session } from '@shared/sessions'
import type { StatePatch } from '../types'
import { notImplemented } from '../../harness/not-implemented'
import type { ChatLog } from '../../harness/ports'

export type JobTrackerDeps = {
  /** W4's `SessionAccess.loadSession`; undefined when the session was deleted. */
  loadSession: (sessionId: string) => Promise<Session | undefined>
  /** W4's `updateState`: runs the patch under the session write lock (function form sees fresh state). */
  updateState: (sessionId: string, patch: StatePatch) => Promise<Session>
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
 * appends `job.id` to `state.waitingOn` (no duplicates) with the FUNCTION form of `updateState`, so
 * parallel tracks and W1's removals never lose each other's ids. A deleted session (`loadSession` →
 * undefined) makes it a no-op: no block, no state write, no throw. Used by `ctx.enqueue` and, through an injected
 * hook, by W3's `jobs:retry` handler so a retried waited job resumes the session.
 */
export function createJobTracker(deps: JobTrackerDeps): TrackJob {
  void deps
  return notImplemented('createJobTracker')
}
