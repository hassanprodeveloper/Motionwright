import { TERMINAL_JOB_STATUSES } from '@shared/jobs'
import type { Job } from '@shared/jobs'
import type { SessionStore } from '../../sessions/store'
import type { TurnRunnerService } from './types'
import type { EventBus, JobQueue } from '../ports'
import { backgroundResultPrompt, resumeNote } from './background-result'
import { createSessionWriter } from './session-writer'

export type AutoResumeDeps = {
  jobs: Pick<JobQueue, 'onChange' | 'list'>
  sessions: SessionStore
  runner: Pick<TurnRunnerService, 'isRunning' | 'resume' | 'onTurnEnd'>
  bus: Pick<EventBus, 'session' | 'sessionsChanged'>
  now: () => number
  newId: () => string
}

export type AutoResume = {
  /** Unsubscribes; job changes after this are ignored. Called at quit before `queue.shutdown()`. */
  stop: () => void
  /** Resolves once every job change and turn end seen so far is fully handled (writes, events, resumes). */
  settled: () => Promise<void>
}

/** True for `done`, `failed`, `cancelled`, `interrupted`. */
export const isTerminal = (job: Pick<Job, 'status'>): boolean =>
  TERMINAL_JOB_STATUSES.includes(job.status)

const without = (ids: readonly string[], drop: (id: string) => boolean): string[] =>
  ids.filter((id) => !drop(id))

/**
 * Wakes sessions when jobs end (ADR 0022, spec 047 AC-29..AC-32, AC-37). Boot order: `wipeLegacyData()` →
 * `queue.recover()` → `bootHarness()` → `startAutoResume()`. Start: every terminal job (typically
 * `interrupted` by the restart) still listed in a session's `state.waitingOn` is removed from it and the
 * session set `needs-you` + unread, without a resume; then it subscribes to `queue.onChange`. On a job
 * reaching a terminal status:
 * - `waitedOn` and listed in `session.state.waitingOn`: remove it from `waitingOn`; when no turn runs, call
 *   `runner.resume` with `backgroundResultPrompt([job])` and `resumeNote([job])`; when a turn runs, keep it
 *   and, after that turn ends, resume once with every job that finished meanwhile.
 * - otherwise: no turn; unread, and status `working` while another waited job is pending, else `needs-you`;
 *   while a turn runs this happens after it ends.
 * Every `waitingOn` change uses the function form of `sessions.update`; a missing (deleted) session makes
 * every write a no-op: no throw, no event, no resume. Resumes run whether or not the session has an open tab.
 * Non-terminal changes and a job seen terminal before are ignored.
 */
export async function startAutoResume(deps: AutoResumeDeps): Promise<AutoResume> {
  const writer = createSessionWriter(deps)
  const seen = new Set<string>()
  const waiting = new Map<string, Job[]>() // finished during a running turn, resumed after it
  const marks = new Set<string>() // unread marks deferred until the running turn ends
  let stopped = false
  const inFlight = new Set<Promise<unknown>>()
  const track = (work: Promise<unknown>): void => {
    const p = work.catch(() => undefined).finally(() => inFlight.delete(p))
    inFlight.add(p)
  }

  /** Unread, and `working` while another waited job is pending, else `needs-you` (decided under the lock). */
  const mark = async (sessionId: string): Promise<void> => {
    if ((await deps.sessions.get(sessionId))?.state.paused) return // a paused chat keeps its status
    const session = await writer.update(sessionId, (s) => ({
      status: s.state.waitingOn.length > 0 ? 'working' : 'needs-you',
      unread: true,
    }))
    if (!session) return
    deps.bus.session({ sessionId, type: 'status', status: session.status })
    deps.bus.sessionsChanged()
  }
  const resume = async (sessionId: string, jobs: Job[]): Promise<void> => {
    // A paused chat starts no automatic turn (spec 054 AC-21); "continue" reports what ended meanwhile.
    if ((await deps.sessions.get(sessionId))?.state.paused) return
    await deps.runner.resume(sessionId, backgroundResultPrompt(jobs), resumeNote(jobs))
  }

  const onEnded = async (job: Job): Promise<void> => {
    const sessionId = job.sessionId
    const session = await deps.sessions.get(sessionId)
    if (!session) return
    const listed = job.waitedOn && session.state.waitingOn.includes(job.id)
    if (listed) {
      const drop = (id: string): boolean => id === job.id
      const updated = await writer.update(sessionId, (s) => ({
        state: { ...s.state, waitingOn: without(s.state.waitingOn, drop) },
      }))
      if (!updated) return
    }
    const running = deps.runner.isRunning(sessionId)
    if (listed && running) waiting.set(sessionId, [...(waiting.get(sessionId) ?? []), job])
    else if (listed) await resume(sessionId, [job])
    else if (running) marks.add(sessionId)
    else await mark(sessionId)
  }

  const offTurnEnd = deps.runner.onTurnEnd((sessionId) => {
    if (stopped) return
    const jobs = waiting.get(sessionId)
    const marked = marks.delete(sessionId)
    waiting.delete(sessionId)
    if (jobs?.length) track(resume(sessionId, jobs))
    else if (marked) track(mark(sessionId))
  })

  await recoverAtBoot(deps, writer, seen)

  const offChange = deps.jobs.onChange((job) => {
    if (stopped || !isTerminal(job) || seen.has(job.id)) return
    seen.add(job.id)
    track(onEnded(job))
  })
  return {
    settled: async () => {
      while (inFlight.size > 0) await Promise.all(inFlight)
    },
    stop: () => {
      stopped = true
      offChange()
      offTurnEnd()
    },
  }
}

/** AC-37: waited jobs that ended while the app was closed (interrupted, or gone) set needs-you, no resume. */
async function recoverAtBoot(
  deps: AutoResumeDeps,
  writer: ReturnType<typeof createSessionWriter>,
  seen: Set<string>,
): Promise<void> {
  const jobs = new Map((await deps.jobs.list()).map((j) => [j.id, j]))
  const ended = (id: string): boolean => {
    const job = jobs.get(id)
    return !job || isTerminal(job)
  }
  for (const job of jobs.values()) if (isTerminal(job)) seen.add(job.id)
  for (const session of await deps.sessions.list()) {
    if (!session.state.waitingOn.some(ended)) continue
    const updated = await writer.update(session.id, (s) => ({
      state: { ...s.state, waitingOn: without(s.state.waitingOn, ended) },
    }))
    if (updated && !session.state.paused)
      await writer.status(session.id, { status: 'needs-you', unread: true })
  }
}
