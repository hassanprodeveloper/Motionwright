import type { JobSummary } from '@shared/jobs'
import type { SessionSummary } from '@shared/sessions'

/** Pure helpers behind the live queue hooks (spec 049). */

/** Replaces the job with the same id, or adds it. */
export function upsertJob(jobs: readonly JobSummary[], job: JobSummary): JobSummary[] {
  const at = jobs.findIndex((j) => j.id === job.id)
  if (at < 0) return [...jobs, job]
  const next = [...jobs]
  next[at] = job
  return next
}

/**
 * The first `jobs:list` answer merged with changes pushed while it was on its way: a pushed job is
 * newer than the listed copy, so it wins.
 */
export function mergeListed(
  listed: readonly JobSummary[],
  pushed: readonly JobSummary[],
): JobSummary[] {
  return pushed.reduce<JobSummary[]>((all, job) => upsertJob(all, job), [...listed])
}

/** Session id → title. */
export function titlesOf(sessions: readonly SessionSummary[]): Record<string, string> {
  return Object.fromEntries(sessions.map((s) => [s.id, s.title]))
}
