import type { Session, SessionSummary } from '@shared/sessions'
import type { FirstMessage, TabsResult } from '@shared/ipc/harness/contract-sessions'
import type { EventBus, TurnRunner } from '../harness/ports'
import { notImplemented } from '../harness/not-implemented'
import type { ChatService } from './chat/service'
import type { SessionStore } from './store'
import type { TabsService } from './tabs-service'
import type { JobControl, SessionTrash } from './types'

export type SessionServiceDeps = {
  store: SessionStore
  tabs: TabsService
  dataDir: string
  /** The first message goes through the chat service, so it gets every `chat:send` check. */
  chat: Pick<ChatService, 'send'>
  turns: Pick<TurnRunner, 'cancel' | 'isRunning' | 'idle'>
  jobs: JobControl
  trash: SessionTrash
  bus: EventBus
}

/**
 * Sessions for IPC (spec 050). Status and unread are written by W1 only (review round 1); this service
 * only clears unread (`markRead`).
 */
export type SessionService = {
  /** Top-level sessions only (no `parentSessionId`, AC-51); newest activity first, ties by id (AC-1). */
  list: () => Promise<SessionSummary[]>
  /**
   * AC-2..AC-4: creates, opens as active tab, then `chat.send(id, message, 'queue')` when a first
   * message is given. When that send is refused the new session is removed (store.delete, it holds
   * nothing yet) and the error is rethrown.
   */
  create: (input: {
    message?: FirstMessage
  }) => Promise<{ session: SessionSummary; tabs: TabsResult }>
  get: (id: string) => Promise<Session | undefined>
  /** AC-5. */
  rename: (id: string, title: string) => Promise<SessionSummary>
  /**
   * AC-6, in this order: clear `state.waitingOn` with `store.update`'s function form (touch: false, so
   * auto-resume cannot start a turn), `turns.cancel` and cancel every unfinished job, `turns.idle`, close
   * the tab, then `trash.put(<data>/sessions/<id>, { kind: 'session', title })` (a move, never a hard
   * delete), then `sessions:changed`. An idle session goes through the same steps.
   */
  delete: (id: string) => Promise<void>
  /** AC-7: clears unread (touch: false); no write when already read. */
  markRead: (id: string) => Promise<void>
}

export const toSummary = (s: Session): SessionSummary => ({
  id: s.id,
  title: s.title,
  status: s.status,
  unread: s.unread,
  updatedAt: s.updatedAt,
})

export function createSessionService(deps: SessionServiceDeps): SessionService {
  const todo = (what: string) => (): never => notImplemented(`sessions.${what}`)
  void deps
  return {
    list: todo('list'),
    create: todo('create'),
    get: todo('get'),
    rename: todo('rename'),
    delete: todo('delete'),
    markRead: todo('markRead'),
  }
}
