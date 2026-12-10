import type { Job } from '@shared/jobs'
import { notImplemented } from '../../../harness/not-implemented'

/** Most jobs `jobs_status` lists at once: active first, then the newest finished. */
export const STATUS_LIST_MAX = 10

/**
 * One line per job for the agent, for example
 * `Exporting poster (id …): running, "Capturing frames", 45%` or
 * `Rendering Launch video (id …): queued, 2 ahead` or `…: failed: Chrome crashed`.
 * `ahead` is the number of jobs before it in its lane (queued jobs only).
 */
export function describeJob(job: Job, ahead?: number): string {
  return notImplemented(`describeJob(${job.id}, ${ahead ?? '-'})`)
}

/**
 * The `jobs_status` summary for a session's jobs: queued and running first (oldest first), then
 * finished jobs newest first, at most STATUS_LIST_MAX lines; "No jobs in this chat." when empty.
 * `all` is every job in the queue (for "ahead" counts across sessions).
 */
export function statusSummary(sessionJobs: Job[], all: Job[]): string {
  return notImplemented(`statusSummary(${sessionJobs.length}, ${all.length})`)
}
