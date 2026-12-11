import type { z } from 'zod'
import type { QueuedMessage } from '@shared/blocks-stream'
import { JobSummary } from '@shared/jobs'
import type { SessionEvent } from '@shared/session-events'
import type { SessionSummary } from '@shared/sessions'
import type { harnessEvents } from '@shared/ipc/harness/events'
import type { EventBus } from './ports'

export type HarnessEventName = keyof typeof harnessEvents
/** Sends one push event to every window (webContents.send in production). */
export type Push = <E extends HarnessEventName>(
  event: E,
  payload: z.input<(typeof harnessEvents)[E]>,
) => void

export type EventBusDeps = {
  /** Highest seq already saved for a session (`lastSeqSync` from chat-log.ts); read once per session. */
  savedSeq: (sessionId: string) => number
  push: Push
  /** Fresh sidebar rows for `sessions:changed` (newest activity first). */
  summaries: () => Promise<SessionSummary[]>
  /** Runs the coalesced `sessions:changed` later in this tick; default `queueMicrotask`. Tests pass a manual one. */
  schedule?: (task: () => void) => void
}

export type HarnessEventBus = EventBus & {
  /** The queue of the last `queue` event seen for the session (for `chat:open`); [] when none. */
  lastQueue: (sessionId: string) => QueuedMessage[]
  /**
   * Highest seq stamped for the session so far (saved or live-only, e.g. transient patches); seeds
   * from `savedSeq` like `session()`. `chat:open` returns max(saved lastSeq, this) (review round 1).
   */
  currentSeq: (sessionId: string) => number
}

/**
 * The EventBus (spec 050 AC-19, AC-21, AC-22). `session()` stamps the next seq of that session (first
 * is 1; after a restart it continues from `savedSeq`) and pushes the event on `session:event`. It never
 * writes files: saving is the ChatLog's job (`chat-log.ts`). `sessionsChanged()` calls in the same tick
 * coalesce into one `sessions:changed` push.
 * `jobChanged(job)` pushes `jobs:changed` with the job's `JobSummary` (payload dropped).
 */
export function createEventBus(deps: EventBusDeps): HarnessEventBus {
  const seqs = new Map<string, number>()
  const queues = new Map<string, QueuedMessage[]>()
  const schedule = deps.schedule ?? queueMicrotask
  let pending = false

  const currentSeq = (sessionId: string): number => {
    let seq = seqs.get(sessionId)
    if (seq === undefined) {
      seq = deps.savedSeq(sessionId)
      seqs.set(sessionId, seq)
    }
    return seq
  }

  return {
    currentSeq,
    session: (input) => {
      const seq = currentSeq(input.sessionId) + 1
      seqs.set(input.sessionId, seq)
      const event = { ...input, seq } as SessionEvent
      if (event.type === 'queue') queues.set(event.sessionId, [...event.change.queue])
      deps.push('session:event', event)
      return event
    },
    jobChanged: (job) => {
      deps.push('jobs:changed', { job: JobSummary.parse(job) })
    },
    sessionsChanged: () => {
      if (pending) return
      pending = true
      schedule(() => {
        pending = false
        void deps
          .summaries()
          .then((sessions) => deps.push('sessions:changed', { sessions }))
          .catch((err: unknown) => console.error('sessions:changed failed', err))
      })
    },
    lastQueue: (sessionId) => queues.get(sessionId) ?? [],
  }
}
