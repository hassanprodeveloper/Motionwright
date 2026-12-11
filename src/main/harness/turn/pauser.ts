import { TERMINAL_JOB_STATUSES } from '@shared/jobs'
import type { SessionState } from '@shared/sessions'
import type { SessionStore } from '../../sessions/store'
import type { ChatLog, JobHold, JobQueue } from '../ports'
import type { AutoRetry } from './auto-retry'
import { resumedPrompt } from './recovery-prompts'
import type { SessionWriter } from './session-writer'
import type { TurnRunnerService } from './types'

export type PauserDeps = {
  sessions: Pick<SessionStore, 'get'>
  writer: SessionWriter
  chat: Pick<ChatLog, 'add' | 'read'>
  queue: Pick<JobQueue, 'list' | 'cancel'> & Pick<JobHold, 'pauseSession' | 'resumeSession'>
  runner: Pick<TurnRunnerService, 'cancel' | 'resume'>
  autoRetry: Pick<AutoRetry, 'cancel'>
  now: () => number
  newId: () => string
}

export type Pauser = {
  pause: (sessionId: string) => Promise<void>
  continue: (sessionId: string) => Promise<void>
  stop: (sessionId: string) => Promise<void>
}

export const PAUSED_NOTE = 'Paused. Say "continue" when you want me to carry on.'
export const CONTINUE_NOTE = 'Continuing after a pause'
export const STOPPED_NOTE = 'Stopped. Finished parts are kept, so continuing later can reuse them.'

const idle = { kind: 'idle', queued: 0 } as const

/** The state with `paused` and `resumeAt` set or cleared (cleared keys are left out). */
const mark = (state: SessionState, paused: boolean): SessionState => {
  const { paused: was, resumeAt, ...rest } = state
  void was
  void resumeAt
  return paused ? { ...rest, paused: true } : rest
}

/**
 * Pause, continue and stop for a chat (spec 054 AC-21 to AC-25). Pause saves `state.paused` (so it survives a
 * restart), cancels waits and automatic retries, holds the queued jobs and ends the running turn; no automatic
 * turn starts while paused. Continue releases the jobs in order and starts one `<resumed>` turn. Stop cancels
 * the chat's jobs and waits; checkpoints stay on disk, so a later continue can reuse finished parts.
 */
export function createPauser(deps: PauserDeps): Pauser {
  const notice = (id: string, text: string, done = false) =>
    deps.chat
      .add(id, { type: 'notice', at: deps.now(), id: deps.newId(), topic: 'pause', text, done })
      .catch(() => undefined)

  return {
    pause: async (id) => {
      const session = await deps.sessions.get(id)
      if (!session || session.state.paused) return
      await deps.autoRetry.cancel(id)
      await deps.writer.update(id, (s) => ({ state: mark(s.state, true) }))
      await deps.queue.pauseSession(id)
      await notice(id, PAUSED_NOTE)
      await deps.runner.cancel(id) // ends a running turn; the loop then keeps the status `paused`
      await deps.writer.status(id, { status: 'paused', unread: false, activity: idle })
    },
    continue: async (id) => {
      const session = await deps.sessions.get(id)
      if (!session?.state.paused) return
      const jobs = await deps.queue.list({ sessionId: id })
      const { blocks } = await deps.chat.read(id)
      const pausedAt = blocks.findLast((b) => b.type === 'notice' && b.topic === 'pause')?.at ?? 0
      const held = jobs.filter((j) => j.status === 'paused')
      const ended = jobs.filter(
        (j) => TERMINAL_JOB_STATUSES.includes(j.status) && Date.parse(j.endedAt ?? '') >= pausedAt,
      )
      const fresh = await deps.writer.update(id, (s) => ({ state: mark(s.state, false) }))
      if (!fresh) return
      await deps.queue.resumeSession(id)
      await deps.writer.status(id, { status: 'working', unread: false, activity: idle })
      await deps.runner.resume(id, resumedPrompt(fresh, held, ended), CONTINUE_NOTE)
    },
    stop: async (id) => {
      const session = await deps.sessions.get(id)
      if (!session) return
      await deps.autoRetry.cancel(id)
      for (const job of await deps.queue.list({ sessionId: id }))
        if (!TERMINAL_JOB_STATUSES.includes(job.status)) await deps.queue.cancel(job.id)
      await deps.writer.update(id, (s) => ({ state: { ...mark(s.state, false), waitingOn: [] } }))
      await deps.runner.cancel(id)
      await notice(id, STOPPED_NOTE, true)
      await deps.writer.status(id, { status: 'idle', unread: false, activity: idle })
    },
  }
}
