import type { JobQueue } from '../../../harness/ports'
import { notImplemented } from '../../../harness/not-implemented'
import type { HarnessHandlers } from '../register'

type JobsChannels = 'jobs:list' | 'jobs:get' | 'jobs:cancel' | 'jobs:retry'

/**
 * W3's handler group (spec 049, AC-25): maps each `jobs:*` channel to the queue and strips `payload`
 * so the renderer only gets `JobSummary`. W4 spreads it into the full handler set at cutover.
 */
export const jobsHandlers = (queue: JobQueue): Pick<HarnessHandlers, JobsChannels> =>
  notImplemented(`jobsHandlers(${typeof queue})`)
