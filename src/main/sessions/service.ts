import { join } from 'node:path'
import { TERMINAL_JOB_STATUSES } from '@shared/jobs'
import { NEW_SESSION_TITLE, type Session, type SessionSummary } from '@shared/sessions'
import type { FirstMessage, TabsResult } from '@shared/ipc/harness/contract-sessions'
import type { EventBus, TurnRunner } from '../harness/ports'
import type { ChatService } from './chat/service'
import type { SessionStore } from './store'
import type { TabsService } from './tabs-service'
import { titleFromMessage } from './title'
import { SessionErrors, type JobControl, type SessionTrash } from './types'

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
  const { store, tabs, bus } = deps
  const mustGet = async (id: string): Promise<Session> => {
    const s = await store.get(id)
    if (!s) throw new Error(SessionErrors.missing)
    return s
  }

  return {
    list: async () =>
      (await store.list()).filter((s) => s.parentSessionId === undefined).map(toSummary),
    create: async ({ message }) => {
      const session = await store.create(
        message ? titleFromMessage(message.text) : NEW_SESSION_TITLE,
      )
      const opened = await tabs.open(session.id)
      bus.sessionsChanged()
      if (message) {
        try {
          await deps.chat.send(session.id, { ...message }, 'queue')
        } catch (err) {
          if (opened.kind === 'ok') await tabs.close(session.id)
          await store.delete(session.id)
          bus.sessionsChanged()
          throw err
        }
      }
      const tabsNow =
        opened.kind === 'ok' ? { kind: 'ok' as const, tabs: await tabs.read() } : opened
      return { session: toSummary((await store.get(session.id)) ?? session), tabs: tabsNow }
    },
    get: (id) => store.get(id),
    rename: async (id, title) => {
      await mustGet(id)
      const s = await store.rename(id, title.trim())
      bus.sessionsChanged()
      return toSummary(s)
    },
    delete: async (id) => {
      const session = await mustGet(id)
      await store.update(id, (s) => ({ state: { ...s.state, waitingOn: [] } }), { touch: false })
      await deps.turns.cancel(id)
      const jobs = await deps.jobs.list({ sessionId: id })
      for (const j of jobs.filter((j) => !TERMINAL_JOB_STATUSES.includes(j.status))) {
        await deps.jobs
          .cancel(j.id)
          .catch((err: unknown) => console.error('job cancel failed', err))
      }
      await deps.turns.idle(id)
      await tabs.close(id)
      await deps.trash.put(join(deps.dataDir, 'sessions', id), {
        kind: 'session',
        title: session.title,
      })
      bus.sessionsChanged()
    },
    markRead: async (id) => {
      const s = await mustGet(id)
      if (!s.unread) return
      await store.update(id, { unread: false }, { touch: false })
      bus.sessionsChanged()
    },
  }
}
