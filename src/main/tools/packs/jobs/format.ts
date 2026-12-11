import type { Job } from '@shared/jobs'

/** Most jobs `jobs_status` lists at once: active first, then the newest finished. */
export const STATUS_LIST_MAX = 10

/**
 * One line per job for the agent, for example
 * `Exporting poster (id …): running, "Capturing frames", 45%` or
 * `Rendering Launch video (id …): queued, 2 ahead` or `…: failed: Chrome crashed`.
 * `ahead` is the number of jobs before it in its lane (queued jobs only).
 */
export function describeJob(job: Job, ahead?: number): string {
  const head = `${job.label} (id ${job.id}): ${job.status}`
  const parts: string[] = []
  if (job.status === 'running') {
    if (job.step) parts.push(`"${job.step}"`)
    if (job.progress !== undefined) parts.push(`${Math.round(job.progress * 100)}%`)
  }
  if (job.status === 'queued' && ahead !== undefined) parts.push(`${ahead} ahead`)
  const tail = parts.length > 0 ? `, ${parts.join(', ')}` : ''
  if (job.error && (job.status === 'failed' || job.status === 'interrupted'))
    return `${head}${tail}: ${job.error.slice(0, ERROR_IN_LINE)}`
  if (job.status === 'done' && job.result)
    return `${head}${tail}: ${job.result.summary.slice(0, 200)}`
  return `${head}${tail}`
}

const ERROR_IN_LINE = 300
const isActive = (j: Job): boolean => j.status === 'queued' || j.status === 'running'
const finishedAt = (j: Job): string => j.endedAt ?? j.createdAt

/** Queued jobs created before `job` in its lane (the queue is FIFO per lane). */
export const queuedAhead = (job: Job, all: Job[]): number =>
  all.filter(
    (j) =>
      j.status === 'queued' &&
      j.lane === job.lane &&
      j.id !== job.id &&
      j.createdAt <= job.createdAt,
  ).length

/**
 * The `jobs_status` summary for a session's jobs: queued and running first (oldest first), then
 * finished jobs newest first, at most STATUS_LIST_MAX lines; "No jobs in this chat." when empty.
 * `all` is every job in the queue (for "ahead" counts across sessions).
 */
export function statusSummary(sessionJobs: Job[], all: Job[]): string {
  if (sessionJobs.length === 0) return 'No jobs in this chat.'
  const active = sessionJobs.filter(isActive).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const finished = sessionJobs
    .filter((j) => !isActive(j))
    .sort((a, b) => finishedAt(b).localeCompare(finishedAt(a)))
  const shown = [...active, ...finished].slice(0, STATUS_LIST_MAX)
  const lines = shown.map((j) =>
    describeJob(j, j.status === 'queued' ? queuedAhead(j, all) : undefined),
  )
  const hidden = sessionJobs.length - shown.length
  const header = `${active.length} active, ${finished.length} finished${hidden > 0 ? ` (${hidden} older not shown)` : ''}:`
  return [header, ...lines].join('\n')
}
