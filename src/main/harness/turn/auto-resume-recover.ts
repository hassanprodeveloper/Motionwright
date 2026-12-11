import { TERMINAL_JOB_STATUSES } from '@shared/jobs'
import type { Job } from '@shared/jobs'
import type { AutoResumeDeps } from './auto-resume'
import type { createSessionWriter } from './session-writer'

/** True for `done`, `failed`, `cancelled`, `interrupted`. */
export const isTerminal = (job: Pick<Job, 'status'>): boolean =>
  TERMINAL_JOB_STATUSES.includes(job.status)

export const without = (ids: readonly string[], drop: (id: string) => boolean): string[] =>
  ids.filter((id) => !drop(id))

/**
 * AC-37: waited jobs that ended while the app was closed (interrupted, or gone) set needs-you, no resume.
 * Returns the waited jobs that ended in this run (after `bootedAt`, not interrupted) for a normal resume.
 */
export async function recoverAtBoot(
  deps: AutoResumeDeps,
  writer: ReturnType<typeof createSessionWriter>,
  seen: Set<string>,
): Promise<Job[]> {
  const jobs = new Map((await deps.jobs.list()).map((j) => [j.id, j]))
  const thisRun = (job: Job): boolean =>
    deps.bootedAt !== undefined &&
    job.status !== 'interrupted' &&
    job.endedAt !== undefined &&
    Date.parse(job.endedAt) >= deps.bootedAt
  const handled = new Set(seen) // ended after the subscription: already handled as a normal end
  const fresh = [...jobs.values()].filter(
    (j) => isTerminal(j) && j.waitedOn && thisRun(j) && !handled.has(j.id),
  )
  const ended = (id: string): boolean => {
    const job = jobs.get(id)
    return !handled.has(id) && (!job || (isTerminal(job) && !thisRun(job)))
  }
  for (const job of jobs.values()) if (isTerminal(job)) seen.add(job.id)
  for (const session of await deps.sessions.list()) {
    if (!session.state.waitingOn.some(ended)) continue
    const updated = await writer.update(session.id, (s) => ({
      state: { ...s.state, waitingOn: without(s.state.waitingOn, ended) },
    }))
    if (updated && !session.state.paused)
      await writer.status(session.id, { status: 'needs-you', unread: true })
  }
  return fresh
}
