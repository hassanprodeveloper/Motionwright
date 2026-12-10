import type { UserMessage } from '@shared/chat-blocks'
import type { Session, SessionSummary } from '@shared/sessions'
import type { TabsResult } from '@shared/ipc/harness/contract-sessions'
import type { EventBus, TurnRunner } from '../harness/ports'
import { notImplemented } from '../harness/not-implemented'
import type { StatusTrigger } from './status'
import type { SessionStore } from './store'
import type { TabsService } from './tabs-service'
import type { JobControl, SessionTrash } from './types'

export type SessionServiceDeps = {
  store: SessionStore
  tabs: TabsService
  dataDir: string
  turns: Pick<TurnRunner, 'send' | 'cancel' | 'isRunning' | 'idle'>
  jobs: JobControl
  trash: SessionTrash
  bus: EventBus
}

export type SessionService = {
  /** Newest activity (`updatedAt`) first, ties by id (AC-1). */
  list: () => Promise<SessionSummary[]>
  /** AC-2..AC-4: creates, opens as active tab, sends the first text message if given. */
  create: (input: {
    message?: UserMessage
  }) => Promise<{ session: SessionSummary; tabs: TabsResult }>
  get: (id: string) => Promise<Session | undefined>
  /** AC-5. */
  rename: (id: string, title: string) => Promise<SessionSummary>
  /**
   * AC-6: cancels the running turn (and waits for `turns.idle`) and unfinished jobs, closes the tab,
   * then moves `<data>/sessions/<id>` to the trash with `{ kind: 'session', title }`.
   */
  delete: (id: string) => Promise<void>
  /** AC-7: clears unread; no write when already read. */
  markRead: (id: string) => Promise<void>
  /**
   * AC-8: applies `nextStatus`, sets unread by `unreadAfter`, saves, pushes a `status` session event
   * and `sessions:changed`. Called by the TurnRunner (W1) and the job resume path (W1/W3). A turn that
   * ends while a waited-on job is pending stays `working`; failed turns become `failed` + unread.
   */
  report: (id: string, trigger: StatusTrigger) => Promise<Session>
}

export const toSummary = (s: Session): SessionSummary => ({
  id: s.id,
  title: s.title,
  status: s.status,
  unread: s.unread,
  updatedAt: s.updatedAt,
})

/** Sessions for IPC and for the TurnRunner (spec 050). */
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
    report: todo('report'),
  }
}
