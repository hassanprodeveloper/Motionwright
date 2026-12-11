import { z } from 'zod'
import { JobSummary } from '../../jobs'

export { JobSummary }

const JobRef = z.object({ jobId: z.uuid() })
const SessionRef = z.object({ sessionId: z.uuid() })

/** IPC channels of the `jobs` domain (spec 049, ADR 0022). Live updates come on `jobs:changed`. */
export const jobsContract = {
  /** Every job, oldest first (FIFO order); `sessionId` narrows to one chat. */
  'jobs:list': {
    input: z.object({ sessionId: z.uuid().optional() }),
    output: z.array(JobSummary),
  },
  /** `null` when no job has this id. */
  'jobs:get': { input: JobRef, output: JobSummary.nullable() },
  /** Stops a queued or running job. Idempotent: a finished job comes back unchanged. */
  'jobs:cancel': { input: JobRef, output: JobSummary },
  /**
   * Queues a failed or interrupted job again as a new job (`retryOf` = old id); the old one stays as
   * history. The session resumes when it ends if the original was waited on.
   */
  'jobs:retry': { input: JobRef, output: JobSummary },
  /** Holds the chat's queued jobs; a running resumable job stops at its next part (spec 054 AC-21). */
  'jobs:pause': { input: SessionRef, output: z.void() },
  /** Releases the held jobs in order and starts one turn that carries on (spec 054 AC-22). */
  'jobs:continue': { input: SessionRef, output: z.void() },
  /** "Pause all": holds every queued job app-wide (spec 054 AC-26). */
  'jobs:pauseAll': { input: z.void(), output: z.void() },
  'jobs:resumeAll': { input: z.void(), output: z.void() },
  /** Whether the whole queue is paused (the queue sheet button). */
  'jobs:queueState': { input: z.void(), output: z.object({ pausedAll: z.boolean() }) },
} as const
export type JobsContract = typeof jobsContract
