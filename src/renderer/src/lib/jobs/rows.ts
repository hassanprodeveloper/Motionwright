import type { JobStatus, JobSummary } from '@shared/jobs'
import { jobsAhead, orderJobs } from './order'
import { percent, statusTone, statusWord, waitingText } from './words'
import type { JobTone } from './words'

/** Shown when a job's session was deleted. */
export const DELETED_SESSION_TITLE = 'Deleted chat'

/** One line of the queue sheet, ready to draw. */
export type JobRow = {
  id: string
  sessionId: string
  sessionTitle: string
  label: string
  status: JobStatus
  statusWord: string
  tone: JobTone
  /**
   * Second line: running → the step (or "Starting"); queued → waitingText(jobsAhead);
   * failed/interrupted → the error; done → the result summary; cancelled → "".
   */
  detail: string
  /** Whole percent while running with known progress, else undefined (no bar). */
  percent?: number
  canCancel: boolean
  /** The chat has work that can be held (queued or running). */
  canPause: boolean
  /** The job is held (spec 054). */
  canContinue: boolean
  /** failed/interrupted, the session still exists (title known) and no job has `retryOf` = this id. */
  canRetry: boolean
}

/** Orders with `orderJobs` and maps each job to a row. `titles` maps session id → title. */
export function jobRows(
  jobs: readonly JobSummary[],
  titles: Readonly<Record<string, string>>,
): JobRow[] {
  const retried = new Set(jobs.map((j) => j.retryOf).filter((id) => id !== undefined))
  return orderJobs(jobs).map((job) => {
    const title = titles[job.sessionId]
    const failed = job.status === 'failed' || job.status === 'interrupted'
    const running = job.status === 'running'
    return {
      id: job.id,
      sessionId: job.sessionId,
      sessionTitle: title ?? DELETED_SESSION_TITLE,
      label: job.label,
      status: job.status,
      statusWord: statusWord(job.status),
      tone: statusTone(job.status),
      detail: detailOf(job, jobs),
      percent: running ? percent(job.progress) : undefined,
      canCancel: running || job.status === 'queued' || job.status === 'paused',
      canPause: running || job.status === 'queued',
      canContinue: job.status === 'paused',
      canRetry: failed && title !== undefined && !retried.has(job.id),
    }
  })
}

function detailOf(job: JobSummary, all: readonly JobSummary[]): string {
  switch (job.status) {
    case 'running':
      return job.step ?? 'Starting'
    case 'queued':
      return waitingText(jobsAhead(job, all))
    case 'failed':
    case 'interrupted':
      return job.error ?? ''
    case 'done':
      return job.result?.summary ?? ''
    default:
      return ''
  }
}
