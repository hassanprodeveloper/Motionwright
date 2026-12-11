import { createTurnInbox } from './inbox'
import type { InboxItem } from './inbox'
import { createTurnLimiter } from './limiter'
import { createSessionWriter } from './session-writer'
import { createToolLabeler } from './tool-label'
import type { TurnDeps, TurnRunnerService } from './types'
import type { Batch } from './batch-prompt'
import { runTurn } from './run-turn'
import type { TurnEnv } from './run-turn'
import { createRetry } from './retry'
import { finishLoop } from './loop-end'

export { RETRY_NOTE, STEER_NOTE } from './batch-prompt'
export { NOTHING_TO_RETRY, TURN_RUNNING } from './retry'

type Live = { ctrl?: AbortController; cancelled: boolean; idle: (() => void)[] }

/**
 * The turn runner (ADR 0020, 0022, 0023; spec 047 AC-16..AC-28, AC-34..AC-36, AC-38..AC-42). Per session at
 * most one turn runs (the inbox); across sessions at most `settings.current().maxConcurrentTurns` (FIFO via
 * `createTurnLimiter`). A session's loop delivers everything waiting as one turn (`run-turn.ts`), then the
 * next batch, then sets the end status (`loop-end.ts`). W1 is the only writer of `status`/`unread` apart
 * from W4's `markRead` and boot reset; a deleted session makes every write a quiet no-op.
 *
 * `send` resolves once the message is accepted, never when the turn ends (`idle` waits). While busy, `queue`
 * waits in the inbox and `interrupt` aborts the running turn so the next one starts with `STEER_NOTE`.
 * `cancel` aborts the turn (or its slot wait) and clears the inbox; `retry` is in `retry.ts`. Every turn
 * continues the session's saved engine session (`run-engine.ts`).
 */
export const createTurnRunner = (deps: TurnDeps): TurnRunnerService => {
  const live = new Map<string, Live>()
  const running = new Set<string>()
  const endListeners = new Set<(sessionId: string) => void>()
  /** The last batch each session delivered (what `retry` runs again). */
  const lastBatch = new Map<string, InboxItem[]>()
  const inbox = createTurnInbox(
    (sessionId, change) => void deps.bus.session({ sessionId, type: 'queue', change }),
    deps.now,
  )
  const writer = createSessionWriter(deps)
  const env: TurnEnv = {
    deps,
    limiter: createTurnLimiter(() => deps.settings.current().maxConcurrentTurns),
    writer,
    label: createToolLabeler(() => deps.catalog.manifests()),
    queued: (id) => inbox.count(id),
    setRunning: (id, on) => void (on ? running.add(id) : running.delete(id)),
  }

  const notifyEnd = (sessionId: string): void => {
    for (const l of endListeners)
      try {
        l(sessionId)
      } catch {
        // a listener must never stop the runner
      }
  }

  async function loop(sessionId: string, state: Live, first: Batch): Promise<void> {
    let batch = first
    try {
      for (;;) {
        if (!batch.retry) lastBatch.set(sessionId, batch.items)
        state.ctrl = new AbortController()
        const outcome = await runTurn(env, sessionId, batch, state.ctrl.signal)
        if (outcome === 'done') deps.autoRetry?.succeeded(sessionId)
        let next = state.cancelled ? [] : inbox.take(sessionId)
        if (next.length === 0) {
          await finishLoop(deps, writer, sessionId, state.cancelled ? 'stopped' : outcome)
          state.cancelled = false
          next = inbox.take(sessionId) // sent while the end status was written
          if (next.length === 0) return
        }
        notifyEnd(sessionId)
        batch = { items: next }
      }
    } finally {
      live.delete(sessionId)
      for (const resolve of state.idle) resolve()
      notifyEnd(sessionId)
    }
  }

  /** Delivers now when the session is free, else waits in the inbox (an interrupt stops the turn). */
  const deliver = (sessionId: string, item: InboxItem): void => {
    const busy = live.get(sessionId)
    if (busy) {
      inbox.push(sessionId, item)
      if (item.mode === 'interrupt') busy.ctrl?.abort()
      return
    }
    start(sessionId, { items: [item] })
  }
  const start = (sessionId: string, batch: Batch): void => {
    const state: Live = { cancelled: false, idle: [] }
    live.set(sessionId, state)
    void loop(sessionId, state, batch)
  }

  const retry = createRetry({
    chat: deps.chat,
    isBusy: (id) => live.has(id),
    lastBatch: (id) => lastBatch.get(id),
    start,
  })

  return {
    send: async (sessionId, prompt, mode) => {
      const { text, imageIds, mentions } = prompt
      await deps.autoRetry?.cancel(sessionId) // a new message cancels a pending wait (AC-16b)
      deliver(sessionId, {
        id: deps.newId(),
        at: deps.now(),
        mode,
        source: 'user',
        text,
        ...(imageIds?.length ? { imageIds } : {}),
        ...(mentions?.length ? { mentions } : {}),
      })
    },
    resume: async (sessionId, prompt, note) =>
      deliver(sessionId, {
        id: deps.newId(),
        at: deps.now(),
        mode: 'queue',
        source: 'harness',
        text: prompt,
        note,
      }),
    cancel: async (sessionId) => {
      const state = live.get(sessionId)
      if (!state) return
      state.cancelled = true
      inbox.clear(sessionId)
      state.ctrl?.abort()
    },
    cancelQueued: async (sessionId, queuedId) => void inbox.cancel(sessionId, queuedId),
    retry,
    isRunning: (sessionId) => running.has(sessionId),
    idle: (sessionId) =>
      new Promise<void>((resolve) => {
        const state = live.get(sessionId)
        if (state) state.idle.push(resolve)
        else resolve()
      }),
    onTurnEnd: (listener) => {
      endListeners.add(listener)
      return () => void endListeners.delete(listener)
    },
  }
}
