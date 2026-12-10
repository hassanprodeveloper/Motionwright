import type { JobSummary } from '@shared/jobs'
import type { JobStatus } from '@shared/jobs'
import { notImplemented } from './stub'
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
  /** failed/interrupted, the session still exists (title known) and no job has `retryOf` = this id. */
  canRetry: boolean
}

/** Orders with `orderJobs` and maps each job to a row. `titles` maps session id → title. */
export function jobRows(
  jobs: readonly JobSummary[],
  titles: Readonly<Record<string, string>>,
): JobRow[] {
  return notImplemented(`jobRows(${jobs.length}, ${Object.keys(titles).length})`)
}
