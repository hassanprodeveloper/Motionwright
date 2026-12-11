import type { EngineFailure } from '@shared/engine'
import type { ResumeAt } from '@shared/sessions'
import { rearmWaits } from './auto-retry-rearm'
import { withResume } from './auto-retry-types'
import { dueAt } from './due-at'
import type { AutoRetry, AutoRetryDeps, Wait } from './auto-retry-types'
import {
  BACKOFF_MS,
  kindFor,
  OFFLINE_POLL_MS,
  waitLabel,
  waitText,
} from './wait-text'

export type { AutoRetry, AutoRetryDeps } from './auto-retry-types'

/** Usage-limit waits allowed for one original turn before the error is shown. */
export const MAX_LIMIT_WAITS = 24

/**
 * Waits out a temporary failure and carries on (spec 054 AC-16 to AC-18). Offline: poll `isOnline` every
 * 15 s, no retry count. Usage limit: until the reported reset (else 1 h), at most 24 waits per original turn, then the error. Other temporary
 * failures: back-off 30 s, 2 min, 10 min, at most 3 per original turn. Every wait is a chat notice with a
 * Cancel token and is saved as `state.resumeAt`; waking from sleep re-checks all waits.
 */
export function createAutoRetry(deps: AutoRetryDeps): AutoRetry {
  const waits = new Map<string, Wait>()
  const counts = new Map<string, number>()
  const limits = new Map<string, number>()
  const forget = (id: string): void => void (counts.delete(id), limits.delete(id))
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
    const limitWaits = wait.limitWaits === undefined ? {} : { limitWaits: wait.limitWaits }
    await save(id, { kind: wait.kind, attempt, ...at, ...limitWaits })
    const activity = { kind: 'idle', queued: 0, label: waitLabel(wait.kind) } as const
    await deps.writer.status(id, { status: 'working', unread: false, activity })
    arm(id, wait)
  }

  const offWake = deps.system.onWake(() => {
    for (const [id, wait] of waits) arm(id, wait)
  })

  return {
    handle: async (id, failure, message) => {
      if (!deps.settings.current().continueAfterBreak) return false
      const session = await deps.sessions.get(id)
      if (!session || session.state.paused) return false
      const kind = kindFor(failure, deps.system.isOnline())
      const used = counts.get(id) ?? 0
      if (kind === 'backoff' && used >= BACKOFF_MS.length) return false
      const limitWaits = (limits.get(id) ?? 0) + 1
      if (kind === 'usage-limit' && limitWaits > MAX_LIMIT_WAITS) {
        forget(id)
        return false
      }
      if (kind === 'usage-limit') limits.set(id, limitWaits)
      const attempt = kind === 'backoff' ? used + 1 : used
      if (kind === 'backoff') counts.set(id, attempt)
      const at = dueAt(failure, kind, attempt, clock.now())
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
      const wait: Wait = {
        kind,
        noticeId,
        token,
        message,
        ...(at === undefined ? {} : { at }),
        ...(kind === 'usage-limit' ? { limitWaits } : {}),
      }
      await begin(id, wait, attempt)
      return true
    },
    has: (id) => waits.has(id),
    cancel: async (id) => {
      forget(id)
      const wait = drop(id)
      if (!wait) return
      await save(id, undefined)
      await patchNotice(id, wait.noticeId, 'Cancelled.')
    },
    cancelByToken: async (id, token) => {
      const wait = waits.get(id)
      if (!wait || wait.token !== token) return
      forget(id)
      drop(id)
      await save(id, undefined)
      await patchNotice(id, wait.noticeId, 'Cancelled.')
      await fail(id, wait.message)
    },
    succeeded: forget,
    rearm: () => rearmWaits({ deps, counts, limits, save, patchNotice, fail, begin }),
    stop: () => {
      offWake()
      for (const wait of waits.values()) wait.stop?.()
      waits.clear()
    },
  }
}
