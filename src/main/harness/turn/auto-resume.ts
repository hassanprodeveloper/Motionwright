import type { Job } from '@shared/jobs'
import type { SessionStore } from '../../sessions/store'
import type { TurnRunnerService } from './types'
import type { EventBus, JobQueue } from '../ports'
import { notImplemented } from '../not-implemented'

export type AutoResumeDeps = {
  jobs: Pick<JobQueue, 'onChange'>
  sessions: SessionStore
  runner: Pick<TurnRunnerService, 'isRunning' | 'resume' | 'onTurnEnd'>
  bus: Pick<EventBus, 'session' | 'sessionsChanged'>
  now: () => number
  newId: () => string
}

/**
 * Wakes sessions when jobs end (ADR 0022, spec 047 AC-29..AC-32). On a job reaching a terminal status:
 * - `waitedOn` and listed in `session.state.waitingOn`: remove it from `waitingOn`; when no turn runs, call
 *   `runner.resume` with `backgroundResultPrompt([job])` and `resumeNote([job])`; when a turn runs, keep it
 *   and, after that turn ends, resume once with every job that finished meanwhile.
 * - otherwise: no turn; status `needs-you` + unread (store, `status` event, `sessionsChanged`), or only unread
 *   while other waited jobs keep the session `working`; while a turn runs this happens after it ends.
 * Resumes run whether or not the session has an open tab.
 * Non-terminal changes and a job seen terminal before are ignored. Returns a stop function.
 */
export const startAutoResume: (deps: AutoResumeDeps) => () => void = () => notImplemented('startAutoResume')

/** True for `done`, `failed`, `cancelled`, `interrupted`. */
export const isTerminal: (job: Pick<Job, 'status'>) => boolean = () => notImplemented('isTerminal')
