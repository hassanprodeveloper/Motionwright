import type { Job, JobSummary } from '@shared/jobs'
import type { JobQueue } from '../../../harness/ports'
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
export const jobsHandlers = ({
  queue,
  afterRetry,
  log,
}: JobsHandlerDeps): Pick<HarnessHandlers, JobsChannels> => ({
  'jobs:list': async ({ sessionId }) =>
    (await queue.list(sessionId ? { sessionId } : undefined)).map(summary),
  'jobs:get': async ({ jobId }) => {
    const job = await queue.get(jobId)
    return job ? summary(job) : null
  },
  'jobs:cancel': async ({ jobId }) => summary(await queue.cancel(jobId)),
  'jobs:retry': async ({ jobId }) => {
    const job = await queue.retry(jobId)
    try {
      await afterRetry(job)
    } catch (error) {
      log(`jobs:retry: tracking the retried job ${job.id} failed`, error)
    }
    return summary(job)
  },
})

/** The job without its payload (the renderer never sees tool input). */
const summary = (job: Job): JobSummary => {
  const { payload, ...rest } = job
  void payload
  return rest
}
