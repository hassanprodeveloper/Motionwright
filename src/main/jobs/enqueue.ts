import { randomUUID } from 'node:crypto'
import { MAX_PENDING_JOBS_PER_SESSION } from '@shared/jobs'
import type { Job } from '@shared/jobs'
import type { JobSpec } from '../tools/types'
import { isoNow } from './clock'
import { persist } from './core'
import type { QueueCore } from './core'
import { JobQueueError } from './errors'
import { positionOf, pump } from './scheduler'

const LABEL_MAX = 120

export const defaultNewId = (): string => randomUUID()

/** Validates and saves a new queued job, then starts it if its lane is free. Call inside the serial. */
export async function enqueueLocked(
  core: QueueCore,
  spec: JobSpec,
  retryOf?: string,
): Promise<{ job: Job; position: number }> {
  if (core.closed) throw new JobQueueError('closed')
  const runner = core.deps.runners.get(spec.kind)
  if (!runner) throw new JobQueueError('unknown-kind', spec.kind)
  if (runner.lane !== spec.lane) throw new JobQueueError('lane-mismatch', `Use ${runner.lane}.`)
  const parsed = runner.payload.safeParse(spec.payload)
  if (!parsed.success) throw new JobQueueError('invalid-payload', parsed.error.message)
  const pending = (await core.deps.store.list()).filter(
    (j) => j.sessionId === spec.sessionId && (j.status === 'queued' || j.status === 'running'),
  )
  if (pending.length >= MAX_PENDING_JOBS_PER_SESSION) throw new JobQueueError('pending-cap')
  const job = await persist(core, {
    id: (core.deps.newId ?? defaultNewId)(),
    sessionId: spec.sessionId,
    lane: spec.lane,
    kind: spec.kind,
    payload: spec.payload,
    label: spec.label.slice(0, LABEL_MAX),
    status: 'queued',
    waitedOn: spec.waitedOn,
    createdAt: isoNow(core.deps.clock),
    ...(retryOf === undefined ? {} : { retryOf }),
  })
  core.waiting[job.lane].push(job.id)
  await pump(core)
  return { job, position: positionOf(core, job) }
}
