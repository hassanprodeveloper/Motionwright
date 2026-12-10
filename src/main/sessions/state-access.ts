import type { Session } from '@shared/sessions'
import { notImplemented } from '../harness/not-implemented'
import type { StatePatch } from '../tools/types'
import type { SessionStore } from './store'

/**
 * What W2's `createContextFactory` gets from W4 (review round 2, spec 050 AC-50; wired in P2-1).
 * Backs the kernel `ToolContext.updateState`.
 */
export type SessionAccess = {
  /** The session as saved now; undefined when it does not exist (deleted). */
  loadSession: (sessionId: string) => Promise<Session | undefined>
  /**
   * Merges a bearings change into the fresh `session.state` through `store.update`'s function form,
   * so it runs inside the session's write lock: an object patch replaces only its keys; a function gets
   * the fresh state and returns the keys to replace. Unknown session → SessionErrors.missing (callers
   * such as auto-resume treat that as a no-op).
   */
  updateState: (sessionId: string, patch: StatePatch) => Promise<Session>
}

export function createSessionAccess(store: Pick<SessionStore, 'get' | 'update'>): SessionAccess {
  const todo = (what: string) => (): never => notImplemented(`sessionAccess.${what}`)
  void store
  return { loadSession: todo('loadSession'), updateState: todo('updateState') }
}
