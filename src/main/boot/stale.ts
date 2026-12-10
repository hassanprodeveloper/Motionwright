import type { JobQueue } from '../harness/ports'
import { notImplemented } from '../harness/not-implemented'
import type { SessionStore } from '../sessions/store'

/**
 * AC-16: no turn survives a restart. Every `working` session becomes `idle` unless one of its
 * `state.waitingOn` jobs is still `queued` (it will run and W1 resumes the session). Writes use
 * `touch: false`; other statuses and `unread` stay. Runs after `queue.recover()`. Returns reset ids.
 */
export async function resetStaleSessions(
  store: Pick<SessionStore, 'list' | 'update'>,
  jobs: Pick<JobQueue, 'get'>,
): Promise<string[]> {
  return notImplemented(`resetStaleSessions(${typeof store}, ${typeof jobs})`)
}
