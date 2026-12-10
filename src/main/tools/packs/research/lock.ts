import { notImplemented } from '../../../harness/not-implemented'

/**
 * A per-session mutex inside the research pack (review round 2). The per-turn counters (keyed on
 * `ctx.turnId`) and the cache/notice files are checked and updated under it, so parallel calls in one turn
 * cannot pass the limit of 3 or write the same cache entry twice. Network calls run outside it.
 */
export type SessionLock = {
  run: <T>(sessionId: string, fn: () => Promise<T>) => Promise<T>
}

export const createSessionLock = (): SessionLock => ({
  run: async (sessionId) => notImplemented(`research session lock (${sessionId})`),
})
