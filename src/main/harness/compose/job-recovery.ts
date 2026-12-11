import type { JobQueueDeps } from '../../jobs/queue'
import type { Core } from './core'
import type { HarnessDeps } from './types'

/**
 * The queue's break-recovery wiring (spec 054 AC-13, AC-14, AC-17, AC-25): `continueAfterBreak` read from
 * settings, the waited-on id swapped in the session when a resumable job is queued again, and the session's
 * pause flag read so held jobs stay held.
 */
export function jobRecovery(deps: HarnessDeps, core: Core): NonNullable<JobQueueDeps['recovery']> {
  return {
    enabled: () => deps.settings.current().continueAfterBreak,
    onRequeued: async (old, next) => {
      if (!old.waitedOn) return
      await core.store
        .update(old.sessionId, (s) => ({
          state: {
            ...s.state,
            waitingOn: s.state.waitingOn.map((id) => (id === old.id ? next.id : id)),
          },
        }))
        .catch(() => undefined) // the chat was deleted meanwhile
    },
    isSessionPaused: async (id) => (await core.store.get(id))?.state.paused === true,
  }
}
