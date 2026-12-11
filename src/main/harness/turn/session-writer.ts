import type { Activity, TurnClock } from '@shared/blocks-stream'
import type { Session, SessionStatus } from '@shared/sessions'
import type { SessionStore, SessionUpdate } from '../../sessions/store'
import type { EventBus } from '../ports'

export type SessionWriter = {
  /** `sessions.update`, or undefined (no throw) when the session is gone (deleted). */
  update: (sessionId: string, patch: SessionUpdate) => Promise<Session | undefined>
  /**
   * Saves `status`/`unread`, then pushes a `status` event and `sessionsChanged`. Nothing is pushed when
   * the session is gone; returns false then.
   */
  status: (
    sessionId: string,
    change: { status: SessionStatus; unread: boolean; activity?: Activity; turn?: TurnClock },
  ) => Promise<boolean>
}

/**
 * Session writes of the turn runner and auto-resume (spec 047 AC-42). W1 is the only writer of `status` and
 * `unread`; every write goes through `SessionStore.update` (serialised per session), and a missing session
 * makes the write a quiet no-op.
 */
export const createSessionWriter = (deps: {
  sessions: SessionStore
  bus: Pick<EventBus, 'session' | 'sessionsChanged'>
}): SessionWriter => {
  const update: SessionWriter['update'] = async (sessionId, patch) => {
    try {
      return await deps.sessions.update(sessionId, patch)
    } catch (err) {
      if (!(await deps.sessions.get(sessionId))) return undefined
      throw err
    }
  }
  return {
    update,
    status: async (sessionId, { status, unread, activity, turn }) => {
      if (!(await update(sessionId, { status, unread }))) return false
      deps.bus.session({
        sessionId,
        type: 'status',
        status,
        ...(activity ? { activity } : {}),
        ...(turn ? { turn } : {}),
      })
      deps.bus.sessionsChanged()
      return true
    },
  }
}
