import type { Session } from '@shared/sessions'
import type { StatePatch } from '../tools/types'
import type { SessionStore } from './store'
import { SessionErrors } from './types'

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
  return {
    loadSession: (sessionId) => store.get(sessionId),
    updateState: async (sessionId, patch) => {
      if (!(await store.get(sessionId))) throw new Error(SessionErrors.missing)
      // store.update throws the same SessionErrors.missing text if the session goes in between.
      return store.update(sessionId, (current) => {
        const change = typeof patch === 'function' ? patch(current.state) : patch
        return { state: { ...current.state, ...change } }
      })
    },
  }
}
