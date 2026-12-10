import type { Job } from '@shared/jobs'
import type { JobQueue } from '../../../harness/ports'
import { notImplemented } from '../../../harness/not-implemented'
import type { HarnessHandlers } from '../register'

type JobsChannels = 'jobs:list' | 'jobs:get' | 'jobs:cancel' | 'jobs:retry'

export type JobsHandlerDeps = {
  queue: JobQueue
  /**
   * Called with the new job after every successful `jobs:retry`. Phase 2 wires W2's
   * `trackJob(sessionId, job)`: it posts the `job` chat block and, when `waitedOn`, adds the id to
   * `state.waitingOn`, so a sheet retry of a waited job resumes the session. Phase 2 adapter:
   * `afterRetry: (j) => trackJob(j.sessionId, j)`. If it throws, `jobs:retry` still returns the new
   * job, logs the error with `log`, and does not cancel the job.
   */
  afterRetry: (job: Job) => Promise<void> | void
  log: (message: string, error: unknown) => void
}

/**
 * W3's handler group (spec 049, AC-25): maps each `jobs:*` channel to the queue and strips `payload`
 * so the renderer only gets `JobSummary`. W4 spreads it into the full handler set at cutover.
 */
export const jobsHandlers = (deps: JobsHandlerDeps): Pick<HarnessHandlers, JobsChannels> =>
  notImplemented(`jobsHandlers(${Object.keys(deps).join(',')})`)
