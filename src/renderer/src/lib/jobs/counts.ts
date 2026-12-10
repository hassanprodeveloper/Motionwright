import type { JobSummary } from '@shared/jobs'
import { notImplemented } from './stub'

export type QueueCounts = {
  running: number
  queued: number
  /** Failed or interrupted jobs that ended after `seenAt` (when the sheet was last opened). */
  failed: number
}

/** Counts for the bottom-bar button. Without `seenAt`, every failed or interrupted job counts. */
export function queueCounts(jobs: readonly JobSummary[], seenAt?: string): QueueCounts {
  return notImplemented(`queueCounts(${jobs.length}, ${seenAt ?? '-'})`)
}

/** "Queue" when idle; "1 running"; "1 running · 3 waiting"; "2 waiting". */
export function queueButtonLabel(counts: QueueCounts): string {
  return notImplemented(`queueButtonLabel(${counts.running})`)
}

/** "1 failed", "2 failed"; "" when there are none. */
export function failedBadgeText(counts: QueueCounts): string {
  return notImplemented(`failedBadgeText(${counts.failed})`)
}
