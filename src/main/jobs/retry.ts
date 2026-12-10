import type { Job } from '@shared/jobs'
import type { QueueCore } from './core'
import { enqueueLocked } from './enqueue'
import { JobQueueError } from './errors'

/**
 * Re-runs a failed or interrupted job as a NEW job with `retryOf` (call inside the serial). The old
 * record stays as history. Refused for other statuses, a deleted chat, a job already retried, and
 * when the chat is at its pending cap.
 */
export async function retryLocked(core: QueueCore, jobId: string): Promise<Job> {
  const { store, sessionExists } = core.deps
  const old = await store.get(jobId)
  if (!old) throw new JobQueueError('not-found')
  if (old.status !== 'failed' && old.status !== 'interrupted')
    throw new JobQueueError('not-retryable')
  if (!(await sessionExists(old.sessionId))) throw new JobQueueError('session-deleted')
  if ((await store.list()).some((j) => j.retryOf === old.id))
    throw new JobQueueError('already-retried')
  const { sessionId, lane, kind, payload, label, waitedOn } = old
  const { job } = await enqueueLocked(
    core,
    { sessionId, lane, kind, payload, label, waitedOn },
    old.id,
  )
  // It may already have started; give back the latest record.
  return (await store.get(job.id)) ?? job
}
