import { MAX_AUTO_ATTEMPTS } from '@shared/jobs'
import type { Job } from '@shared/jobs'
import { persist } from './core'
import type { QueueCore } from './core'
import { enqueueLocked } from './enqueue'

/** Only breaks this recent are carried on from; older interrupted jobs stay for the user to retry. */
const RESUME_WINDOW_MS = 24 * 60 * 60 * 1000

const GAVE_UP = 'The app closed several times while this job ran, so it was stopped. Try it again.'

/**
 * Spec 054 AC-13, AC-14 (call inside the serial, at boot): an `interrupted` job whose runner is
 * `resumable` is queued again as a retry (`retryOf` set, `attempt` + 1) up to MAX_AUTO_ATTEMPTS times, then
 * it fails with a plain reason. `onRequeued` lets the session swap the id it waits on.
 */
export async function requeueResumable(core: QueueCore, jobs: readonly Job[]): Promise<void> {
  const { recovery, runners, clock } = core.deps
  if (!recovery?.enabled()) return
  const retried = new Set(jobs.flatMap((j) => (j.retryOf ? [j.retryOf] : [])))
  for (const job of jobs) {
    if (job.status !== 'interrupted' || retried.has(job.id)) continue
    if (!runners.get(job.kind)?.resumable) continue
    if (!job.endedAt || clock.now() - Date.parse(job.endedAt) > RESUME_WINDOW_MS) continue
    if (!(await core.deps.sessionExists(job.sessionId))) continue
    const attempt = job.attempt ?? 0
    if (attempt >= MAX_AUTO_ATTEMPTS) {
      await persist(core, { ...job, status: 'failed', error: GAVE_UP })
      continue
    }
    const { sessionId, lane, kind, payload, label, waitedOn } = job
    try {
      const { job: next } = await enqueueLocked(
        core,
        { sessionId, lane, kind, payload, label, waitedOn },
        job.id,
        attempt + 1,
      )
      await recovery.onRequeued?.(job, next)
    } catch (e) {
      console.error('[jobs] could not carry on a resumable job', e)
    }
  }
}
