import type { JobSummary } from '@shared/jobs'

export type QueueCounts = {
  running: number
  queued: number
  /** Failed or interrupted jobs that ended after `seenAt` (when the sheet was last opened). */
  failed: number
}

const isNewFailure = (j: JobSummary, seenAt?: string): boolean =>
  (j.status === 'failed' || j.status === 'interrupted') &&
  (seenAt === undefined || (j.endedAt ?? j.createdAt) > seenAt)

/** Counts for the bottom-bar button. Without `seenAt`, every failed or interrupted job counts. */
export function queueCounts(jobs: readonly JobSummary[], seenAt?: string): QueueCounts {
  return {
    running: jobs.filter((j) => j.status === 'running').length,
    queued: jobs.filter((j) => j.status === 'queued').length,
    failed: jobs.filter((j) => isNewFailure(j, seenAt)).length,
  }
}

/** "Queue" when idle; "1 running"; "1 running · 3 waiting"; "2 waiting". */
export function queueButtonLabel(counts: QueueCounts): string {
  const parts: string[] = []
  if (counts.running > 0) parts.push(`${counts.running} running`)
  if (counts.queued > 0) parts.push(`${counts.queued} waiting`)
  return parts.length > 0 ? parts.join(' · ') : 'Queue'
}

/** "1 failed", "2 failed"; "" when there are none. */
export function failedBadgeText(counts: QueueCounts): string {
  return counts.failed > 0 ? `${counts.failed} failed` : ''
}
