import type { Job } from '@shared/jobs'
import type { SessionStore } from '../../sessions/store'
import type { TurnRunnerService } from './types'
import type { EventBus, JobQueue } from '../ports'
import { notImplemented } from '../not-implemented'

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
}

/**
 * Wakes sessions when jobs end (ADR 0022, spec 047 AC-29..AC-32, AC-37). Boot order: `wipeLegacyData()` →
 * `queue.recover()` → `bootHarness()` → `startAutoResume()`. Start: every terminal job (typically `interrupted` by the restart) still listed in a
 * session's `state.waitingOn` is removed from it and the session set `needs-you` + unread, without a resume;
 * then it subscribes to `queue.onChange`. On a job reaching a terminal status:
 * - `waitedOn` and listed in `session.state.waitingOn`: remove it from `waitingOn`; when no turn runs, call
 *   `runner.resume` with `backgroundResultPrompt([job])` and `resumeNote([job])`; when a turn runs, keep it
 *   and, after that turn ends, resume once with every job that finished meanwhile.
 * - otherwise: no turn; unread, and status `working` while another waited job is pending, else `needs-you`
 *   (store, `status` event, `sessionsChanged`); while a turn runs this happens after it ends.
 * W1 is the only writer of session `status`/`unread` besides W4's `markRead` and boot reset.
 * Every `waitingOn` change uses the function form of `sessions.update` (fresh state under the session lock,
 * never read-then-write), so a tool adding a job at the same time is never lost. A missing (deleted) session
 * makes every write a no-op: no throw, no event, no resume.
 * Resumes run whether or not the session has an open tab. Non-terminal changes and a job seen terminal
 * before are ignored.
 */
export const startAutoResume: (deps: AutoResumeDeps) => Promise<AutoResume> = () =>
  notImplemented('startAutoResume')

/** True for `done`, `failed`, `cancelled`, `interrupted`. */
export const isTerminal: (job: Pick<Job, 'status'>) => boolean = () => notImplemented('isTerminal')
