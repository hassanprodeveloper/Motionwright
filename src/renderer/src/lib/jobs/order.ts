import type { JobSummary } from '@shared/jobs'

/** Finished jobs shown in the sheet, newest first; older ones stay on disk. */
export const RECENT_FINISHED_SHOWN = 20

const startOf = (j: JobSummary): string => j.startedAt ?? j.createdAt
const endOf = (j: JobSummary): string => j.endedAt ?? j.createdAt

/**
 * Sheet order: running first (earliest started first), then queued in line order (createdAt,
 * oldest first), then finished (done, failed, cancelled, interrupted) newest `endedAt` first,
 * at most RECENT_FINISHED_SHOWN of them.
 */
export function orderJobs(jobs: readonly JobSummary[]): JobSummary[] {
  const running = jobs.filter((j) => j.status === 'running')
  const queued = jobs.filter((j) => j.status === 'queued')
  const finished = jobs.filter((j) => j.status !== 'running' && j.status !== 'queued')
  return [
    ...running.sort((a, b) => startOf(a).localeCompare(startOf(b))),
    ...queued.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    ...finished.sort((a, b) => endOf(b).localeCompare(endOf(a))).slice(0, RECENT_FINISHED_SHOWN),
  ]
}

/**
 * For a queued job: the jobs before it in its lane, that is the running jobs of that lane plus the
 * queued jobs of that lane created earlier. 0 for jobs that are not queued.
 */
export function jobsAhead(job: JobSummary, all: readonly JobSummary[]): number {
  if (job.status !== 'queued') return 0
  return all.filter(
    (j) =>
      j.id !== job.id &&
      j.lane === job.lane &&
      (j.status === 'running' || (j.status === 'queued' && j.createdAt < job.createdAt)),
  ).length
}
