import type { JobQueue } from '../harness/ports'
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
  const reset: string[] = []
  for (const s of await store.list()) {
    if (s.status !== 'working') continue
    const waited = await Promise.all(s.state.waitingOn.map((id) => jobs.get(id)))
    if (waited.some((j) => j?.status === 'queued')) continue
    await store.update(s.id, { status: 'idle' }, { touch: false })
    reset.push(s.id)
  }
  return reset
}
