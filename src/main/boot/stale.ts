import type { JobQueue } from '../harness/ports'
import type { SessionStore } from '../sessions/store'

/**
 * AC-16: no turn survives a restart. Every `working` session becomes `idle` unless one of its
 * `state.waitingOn` jobs is still `queued` (it will run and W1 resumes the session). Writes use
 * `touch: false`; other statuses and `unread` stay. A paused chat (`state.paused`) is set to `paused` instead. Runs after `queue.recover()`. Returns reset ids.
 */
export async function resetStaleSessions(
  store: Pick<SessionStore, 'list' | 'update'>,
  jobs: Pick<JobQueue, 'get'>,
): Promise<string[]> {
  const reset: string[] = []
  for (const s of await store.list()) {
    if (s.state.paused) {
      // AC-25: a paused chat stays paused across a restart and gets no recovery turn.
      if (s.status !== 'paused') await store.update(s.id, { status: 'paused' }, { touch: false })
      continue
    }
    if (s.status !== 'working') continue
    const waited = await Promise.all(s.state.waitingOn.map((id) => jobs.get(id)))
    // `running` happens when recover() queued a resumable job again and it started at once (AC-14).
    if (waited.some((j) => j && ['queued', 'running', 'paused'].includes(j.status))) continue
    await store.update(s.id, { status: 'idle' }, { touch: false })
    reset.push(s.id)
  }
  return reset
}
