import { randomUUID } from 'node:crypto'
import type { ChatBlock } from '@shared/chat-blocks'
import type { Job } from '@shared/jobs'
import type { SessionEvent, SessionEventInput } from '@shared/session-events'
import type { ChatLog, EventBus, JobQueue, ToolServer } from '../ports'

/** Test-only fakes for the turn runner (spec 047). Real behaviour, in memory. */

export type MemoryChat = ChatLog & {
  blocks: (sessionId: string) => ChatBlock[]
  /** Transient (screen-only) patches, in order. */
  transients: { id: string; patch: Record<string, unknown> }[]
}

/** In-memory ChatLog on top of a RecordingBus (saved blocks and patches are applied in memory). */
export function createMemoryChat(bus: RecordingBus = createRecordingBus()): MemoryChat {
  const all = new Map<string, ChatBlock[]>()
  const transients: MemoryChat['transients'] = []
  const list = (id: string): ChatBlock[] => all.get(id) ?? []
  return {
    transients,
    blocks: list,
    add: async (sessionId, block) => {
      all.set(sessionId, [...list(sessionId), block])
      return bus.session({ sessionId, type: 'block', block })
    },
    patch: async (sessionId, id, patch, opts) => {
      if (opts?.transient) transients.push({ id, patch })
      else
        all.set(
          sessionId,
          list(sessionId).map((b) => (b.id === id ? ({ ...b, ...patch } as ChatBlock) : b)),
        )
      return bus.session({
        sessionId,
        type: 'patch',
        id,
        patch,
        ...(opts?.transient ? { transient: true } : {}),
      })
    },
    read: async (sessionId) => ({
      blocks: list(sessionId),
      lastSeq: bus.events.filter((e) => e.sessionId === sessionId).length - 1,
    }),
  }
}

export type RecordingBus = EventBus & { events: SessionEvent[]; jobs: Job[]; changed: number }

export function createRecordingBus(): RecordingBus {
  const seqs = new Map<string, number>()
  const bus: RecordingBus = {
    events: [],
    jobs: [],
    changed: 0,
    session: (event: SessionEventInput) => {
      const seq = seqs.get(event.sessionId) ?? 0
      seqs.set(event.sessionId, seq + 1)
      const stamped = { ...event, seq } as SessionEvent
      bus.events.push(stamped)
      return stamped
    },
    jobChanged: (job) => void bus.jobs.push(job),
    sessionsChanged: () => void (bus.changed += 1),
  }
  return bus
}

export type FakeToolServer = ToolServer & { opened: string[]; turnIds: string[]; closed: number }

export function createFakeToolServer(
  allowedTools: string[] = ['studio_ask', 'tools_find', 'tools_load'],
): FakeToolServer {
  const server: FakeToolServer = {
    opened: [],
    turnIds: [],
    closed: 0,
    openTurn: async (sessionId, turnId) => {
      server.opened.push(sessionId)
      server.turnIds.push(turnId)
      return {
        serverName: 'motionwright',
        url: 'http://127.0.0.1:9/mcp',
        token: `token-${server.opened.length}`,
        allowedTools,
        close: async () => void (server.closed += 1),
      }
    },
  }
  return server
}

export type FakeJobs = Pick<JobQueue, 'get' | 'list' | 'onChange'> & {
  put: (job: Job) => void
  emit: (job: Job) => void
}

export function createFakeJobs(): FakeJobs {
  const jobs = new Map<string, Job>()
  const listeners = new Set<(job: Job) => void>()
  return {
    get: async (id) => jobs.get(id),
    list: async (filter) =>
      [...jobs.values()].filter((j) => !filter?.sessionId || j.sessionId === filter.sessionId),
    onChange: (listener) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    put: (job) => void jobs.set(job.id, job),
    emit: (job) => {
      jobs.set(job.id, job)
      for (const l of listeners) l(job)
    },
  }
}

export const makeJob = (overrides: Partial<Job> & Pick<Job, 'sessionId'>): Job => ({
  id: randomUUID(),
  lane: 'render',
  kind: 'video.render',
  payload: {},
  label: 'Rendering Launch video',
  status: 'queued',
  waitedOn: true,
  createdAt: new Date(0).toISOString(),
  ...overrides,
})

/** Resolves after pending promises and timers of 0 ms ran. */
export const tick = (ms = 0): Promise<void> => new Promise((r) => setTimeout(r, ms))

/** Session `status` events of one session, in order. */
export const statuses = (bus: RecordingBus, sessionId: string): string[] =>
  bus.events.flatMap((e) => (e.sessionId === sessionId && e.type === 'status' ? [e.status] : []))

/** Polls until `check` is true (fails the test after `ms`). */
export async function until(check: () => boolean | Promise<boolean>, ms = 2_000): Promise<void> {
  const end = Date.now() + ms
  while (!(await check())) {
    if (Date.now() > end) throw new Error('Timed out waiting for a condition')
    await tick(5)
  }
}
