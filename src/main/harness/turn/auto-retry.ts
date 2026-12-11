import type { EngineFailure } from '@shared/engine'
import type { ResumeAt, SessionState } from '@shared/sessions'
import type { Clock } from '../../jobs/clock'
import type { SessionStore } from '../../sessions/store'
import type { ChatLog } from '../ports'
import type { SystemPort } from '../system'
import { rearmWaits } from './auto-retry-rearm'
import type { SessionWriter } from './session-writer'
import {
  BACKOFF_MS,
  DEFAULT_LIMIT_WAIT_MS,
  kindFor,
  OFFLINE_POLL_MS,
  waitLabel,
  waitText,
} from './wait-text'

export type AutoRetryDeps = {
  sessions: Pick<SessionStore, 'get' | 'list'>
  writer: SessionWriter
  chat: Pick<ChatLog, 'add' | 'patch' | 'read'>
  settings: { current: () => { continueAfterBreak: boolean } }
  clock: Clock
  system: SystemPort
  /** The manual retry (`TurnRunner.retry`): automatic and manual retry share one path. */
  retry: (sessionId: string) => Promise<void>
  newId: () => string
}

export type AutoRetry = {
  /** A turn failed for a temporary reason: wait and carry on. False when the failure gets the normal error. */
  handle: (sessionId: string, failure: EngineFailure, message: string) => Promise<boolean>
  has: (sessionId: string) => boolean
  /** Drops the wait without an error (a new message, pause, stop) and forgets the retry count. */
  cancel: (sessionId: string) => Promise<void>
  /** The user pressed Cancel on the notice: drop the wait and show the failure. */
  cancelByToken: (sessionId: string, token: string) => Promise<void>
  /** A turn ended well: the next failure starts a new count. */
  succeeded: (sessionId: string) => void
  /** Boot: waits saved as `state.resumeAt` are armed again (AC-16b). */
  rearm: () => Promise<void>
  stop: () => void
}

type Wait = {
  kind: ResumeAt['kind']
  at?: number
  noticeId: string
  token: string
  message: string
  stop?: () => void
}

const withResume = (state: SessionState, resumeAt: ResumeAt | undefined): SessionState => {
  const { resumeAt: previous, ...rest } = state
  void previous
  return resumeAt ? { ...rest, resumeAt } : rest
}

/**
 * Waits out a temporary failure and carries on (spec 054 AC-16 to AC-18). Offline: poll `isOnline` every
 * 15 s, no retry count. Usage limit: until the reported reset (else 1 h), no count. Other temporary
 * failures: back-off 30 s, 2 min, 10 min, at most 3 per original turn. Every wait is a chat notice with a
 * Cancel token and is saved as `state.resumeAt`; waking from sleep re-checks all waits.
 */
export function createAutoRetry(deps: AutoRetryDeps): AutoRetry {
  const waits = new Map<string, Wait>()
  const counts = new Map<string, number>()
  const { clock } = deps

  const save = (id: string, resumeAt: ResumeAt | undefined) =>
    deps.writer.update(id, (s) => ({ state: withResume(s.state, resumeAt) }))
  const patchNotice = (id: string, noticeId: string, text: string) =>
    deps.chat.patch(id, noticeId, { text, done: true }).catch(() => undefined)
  const drop = (id: string): Wait | undefined => {
    const wait = waits.get(id)
    wait?.stop?.()
    waits.delete(id)
    return wait
  }

  async function fail(id: string, message: string): Promise<void> {
    const block = { type: 'error', at: clock.now(), id: deps.newId(), message, canRetry: true } as const
    await deps.chat.add(id, block).catch(() => undefined)
    await deps.writer.status(id, { status: 'failed', unread: true, activity: { kind: 'idle', queued: 0 } })
  }

  async function fire(id: string): Promise<void> {
    const wait = drop(id)
    if (!wait) return
    await save(id, undefined)
    await patchNotice(id, wait.noticeId, 'Carrying on.')
    await deps.retry(id).catch((e: unknown) => fail(id, e instanceof Error ? e.message : String(e)))
  }

  function arm(id: string, wait: Wait): void {
    wait.stop?.()
    if (wait.kind === 'offline') {
      const tick = (): void => {
        if (deps.system.isOnline()) void fire(id)
        else wait.stop = clock.setTimer(tick, OFFLINE_POLL_MS)
      }
      tick()
      return
    }
    const left = (wait.at ?? clock.now()) - clock.now()
    if (left <= 0) void fire(id)
    else wait.stop = clock.setTimer(() => void fire(id), left)
  }

  async function begin(id: string, wait: Wait, attempt: number): Promise<void> {
    drop(id)
    waits.set(id, wait)
    const at = wait.at === undefined ? {} : { at: new Date(wait.at).toISOString() }
    await save(id, { kind: wait.kind, attempt, ...at })
    const activity = { kind: 'idle', queued: 0, label: waitLabel(wait.kind) } as const
    await deps.writer.status(id, { status: 'working', unread: false, activity })
    arm(id, wait)
  }

  const offWake = deps.system.onWake(() => {
    for (const [id, wait] of waits) arm(id, wait)
  })

  const dueAt = (failure: EngineFailure, kind: Wait['kind'], attempt: number): number | undefined =>
    kind === 'offline'
      ? undefined
      : kind === 'usage-limit'
        ? failure.resetAt
          ? Date.parse(failure.resetAt)
          : clock.now() + DEFAULT_LIMIT_WAIT_MS
        : clock.now() + (BACKOFF_MS[attempt - 1] ?? 0)

  return {
    handle: async (id, failure, message) => {
      if (!deps.settings.current().continueAfterBreak) return false
      const session = await deps.sessions.get(id)
      if (!session || session.state.paused) return false
      const kind = kindFor(failure, deps.system.isOnline())
      const used = counts.get(id) ?? 0
      if (kind === 'backoff' && used >= BACKOFF_MS.length) return false
      const attempt = kind === 'backoff' ? used + 1 : used
      if (kind === 'backoff') counts.set(id, attempt)
      const at = dueAt(failure, kind, attempt)
      const noticeId = deps.newId()
      const token = deps.newId()
      await deps.chat.add(id, {
        type: 'notice',
        at: clock.now(),
        id: noticeId,
        topic: 'wait',
        text: waitText(kind, at, attempt),
        action: { label: 'Cancel', kind: 'cancel-wait', token },
      })
      const wait: Wait = { kind, noticeId, token, message, ...(at === undefined ? {} : { at }) }
      await begin(id, wait, attempt)
      return true
    },
    has: (id) => waits.has(id),
    cancel: async (id) => {
      counts.delete(id)
      const wait = drop(id)
      if (!wait) return
      await save(id, undefined)
      await patchNotice(id, wait.noticeId, 'Cancelled.')
    },
    cancelByToken: async (id, token) => {
      const wait = waits.get(id)
      if (!wait || wait.token !== token) return
      counts.delete(id)
      drop(id)
      await save(id, undefined)
      await patchNotice(id, wait.noticeId, 'Cancelled.')
      await fail(id, wait.message)
    },
    succeeded: (id) => void counts.delete(id),
    rearm: () => rearmWaits({ deps, counts, save, patchNotice, fail, begin }),
    stop: () => {
      offWake()
      for (const wait of waits.values()) wait.stop?.()
      waits.clear()
    },
  }
}
