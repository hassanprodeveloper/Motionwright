import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Job } from '@shared/jobs'
import type { SessionEvent, SessionEventInput } from '@shared/session-events'
import type { QueuedMessage } from '@shared/blocks-stream'
import type { HarnessEventBus } from '../harness/events'
import type { TurnRunner } from '../harness/ports'
import type { JobControl } from './types'

export * from './fakes-chat'

/** Test-only fakes for spec 050's pending tests. Not imported by production code. */
export const tmpData = (): Promise<string> => mkdtemp(join(tmpdir(), 'mw-w4-'))

/** A clock that moves one second per call, so ordering tests need no real-time pauses. */
export function steppingClock(start = '2026-12-11T10:00:00.000Z'): () => Date {
  let t = Date.parse(start)
  return () => new Date((t += 1000))
}

export type TurnCall = { op: string; sessionId: string; args: unknown[] }

export function fakeTurns(
  running: ReadonlySet<string> = new Set(),
  ops: string[] = [],
): TurnRunner & { calls: TurnCall[] } {
  const calls: TurnCall[] = []
  const log = (op: string, sessionId: string, ...args: unknown[]): void => {
    ops.push(`turns.${op}`)
    calls.push({ op, sessionId, args })
  }
  return {
    calls,
    send: async (id, prompt, mode) => log('send', id, prompt, mode),
    cancel: async (id) => log('cancel', id),
    isRunning: (id) => running.has(id),
    cancelQueued: async (id, queuedId) => log('cancelQueued', id, queuedId),
    retry: async (id) => log('retry', id),
    idle: async (id) => log('idle', id),
  }
}

export function fakeJobs(jobs: Job[], ops: string[] = []): JobControl & { cancelled: string[] } {
  const cancelled: string[] = []
  return {
    cancelled,
    list: async (filter) =>
      jobs.filter((j) => !filter?.sessionId || j.sessionId === filter.sessionId),
    cancel: async (jobId) => {
      ops.push('jobs.cancel')
      cancelled.push(jobId)
      const job = jobs.find((j) => j.id === jobId)
      if (!job) throw new Error('no job')
      return { ...job, status: 'cancelled' }
    },
  }
}

/** Records events with a per-session seq; counts sessionsChanged calls. */
/** `savedSeq` plays `lastSeqSync`: the first event of a session continues from it (AC-21). */
export function fakeBus(savedSeq: (sessionId: string) => number = () => 0): HarnessEventBus & {
  events: SessionEvent[]
  changed: number
  jobs: Job[]
  queues: Map<string, QueuedMessage[]>
} {
  const seqs = new Map<string, number>()
  const bus = {
    queues: new Map<string, QueuedMessage[]>(),
    events: [] as SessionEvent[],
    changed: 0,
    jobs: [] as Job[],
    session: (input: SessionEventInput): SessionEvent => {
      const seq = (seqs.get(input.sessionId) ?? savedSeq(input.sessionId)) + 1
      seqs.set(input.sessionId, seq)
      const event = { ...input, seq } as SessionEvent
      bus.events.push(event)
      return event
    },
    jobChanged: (job: Job): void => void bus.jobs.push(job),
    sessionsChanged: (): void => void bus.changed++,
    lastQueue: (sessionId: string): QueuedMessage[] => bus.queues.get(sessionId) ?? [],
    currentSeq: (sessionId: string): number => seqs.get(sessionId) ?? savedSeq(sessionId),
  }
  return bus
}

export const job = (over: Partial<Job> & Pick<Job, 'sessionId'>): Job => ({
  id: crypto.randomUUID(),
  lane: 'render',
  kind: 'video.render',
  payload: {},
  label: 'Rendering',
  status: 'running',
  waitedOn: true,
  createdAt: new Date().toISOString(),
  ...over,
})

/** One `chat.ndjson` line. */
export const line = (event: SessionEvent): string => `${JSON.stringify(event)}\n`
