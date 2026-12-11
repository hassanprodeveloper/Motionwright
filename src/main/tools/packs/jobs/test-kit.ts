import { randomUUID } from 'node:crypto'
import type { Job } from '@shared/jobs'
import { Session } from '@shared/sessions'
import { noElements, noOutputs } from '../../../jobs/test-kit'
import type { ToolContext } from '../../types'

export type JobsAccess = ToolContext['jobs']

/** Test helpers for the jobs pack (spec 049). Not shipped code. */

export const job = (over: Partial<Job> = {}): Job => ({
  id: randomUUID(),
  sessionId: randomUUID(),
  lane: 'render',
  kind: 'video.render',
  payload: {},
  label: 'Rendering Launch video',
  status: 'queued',
  waitedOn: true,
  createdAt: '2026-12-11T10:00:00.000Z',
  ...over,
})

/** In-memory JobsAccess over a fixed job list; `cancel` records calls and flips queued/running. */
export function fakeJobs(jobs: Job[]): JobsAccess & { cancelled: string[] } {
  const cancelled: string[] = []
  return {
    cancelled,
    get: async (id) => jobs.find((j) => j.id === id),
    list: async (filter) =>
      jobs.filter((j) => !filter?.sessionId || j.sessionId === filter.sessionId),
    cancel: async (id) => {
      cancelled.push(id)
      const j = jobs.find((x) => x.id === id)
      if (!j) throw new Error('This job does not exist.')
      if (j.status === 'queued' || j.status === 'running') j.status = 'cancelled'
      return j
    },
  }
}

export function toolContext(sessionId: string, jobs: JobsAccess): ToolContext {
  const now = '2026-12-11T10:00:00.000Z'
  return {
    session: Session.parse({
      id: sessionId,
      title: 'Launch video',
      createdAt: now,
      updatedAt: now,
    }),
    sessionDir: `/tmp/sessions/${sessionId}`,
    dataDir: '/tmp',
    turnId: randomUUID(),
    patchBlock: async () => undefined,
    elements: noElements,
    modulePath: async () => undefined,
    signal: new AbortController().signal,
    emit: async () => randomUUID(),
    updateState: async () =>
      Session.parse({ id: sessionId, title: 'Launch video', createdAt: now, updatedAt: now }),
    outputs: noOutputs,
    enqueue: async () => ({ jobId: randomUUID(), position: 0 }),
    jobs,
  }
}
