import type { JobSummary } from '@shared/jobs'
import { notImplemented } from './stub'

/** Finished jobs shown in the sheet, newest first; older ones stay on disk. */
export const RECENT_FINISHED_SHOWN = 20

/**
 * Sheet order: running first (earliest started first), then queued in line order (createdAt,
 * oldest first), then finished (done, failed, cancelled, interrupted) newest `endedAt` first,
 * at most RECENT_FINISHED_SHOWN of them.
 */
export function orderJobs(jobs: readonly JobSummary[]): JobSummary[] {
  return notImplemented(`orderJobs(${jobs.length})`)
}

/**
 * For a queued job: the jobs before it in its lane, that is the running jobs of that lane plus the
 * queued jobs of that lane created earlier. 0 for jobs that are not queued.
 */
export function jobsAhead(job: JobSummary, all: readonly JobSummary[]): number {
  return notImplemented(`jobsAhead(${job.id}, ${all.length})`)
}
