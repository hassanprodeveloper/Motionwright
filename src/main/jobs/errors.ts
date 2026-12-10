import { MAX_PENDING_JOBS_PER_SESSION } from '@shared/jobs'

/** Why the queue refused a request (spec 049). Tools map these to `{ status: 'error', fix }`. */
export type JobQueueErrorCode =
  | 'unknown-kind'
  | 'lane-mismatch'
  | 'invalid-payload'
  | 'pending-cap'
  | 'not-found'
  | 'not-retryable'
  | 'closed'

/** Plain-words messages; the queue may append detail (for example the Zod issue). */
export const JOB_ERROR_MESSAGES: Record<JobQueueErrorCode, string> = {
  'unknown-kind': 'No tool can run this kind of job.',
  'lane-mismatch': 'This kind of job runs in a different lane.',
  'invalid-payload': 'The job input is not valid.',
  'pending-cap': `This chat already has ${MAX_PENDING_JOBS_PER_SESSION} jobs waiting or running. Wait for one to finish or cancel one, then try again.`,
  'not-found': 'This job does not exist.',
  'not-retryable': 'Only a failed or interrupted job can be tried again.',
  closed: 'The app is closing; no new jobs can start.',
}

export class JobQueueError extends Error {
  readonly code: JobQueueErrorCode
  constructor(code: JobQueueErrorCode, detail?: string) {
    super(detail ? `${JOB_ERROR_MESSAGES[code]} ${detail}` : JOB_ERROR_MESSAGES[code])
    this.name = 'JobQueueError'
    this.code = code
  }
}
