import { notImplemented } from '../harness/not-implemented'
import type { SessionStore } from '../sessions/store'

/**
 * AC-16: no turn survives a restart, so every `working` session becomes `idle` (Emdash pattern).
 * Other statuses and `unread` stay. Returns the ids that were reset.
 */
export async function resetStaleSessions(
  store: Pick<SessionStore, 'list' | 'update'>,
): Promise<string[]> {
  return notImplemented(`resetStaleSessions(${typeof store})`)
}
