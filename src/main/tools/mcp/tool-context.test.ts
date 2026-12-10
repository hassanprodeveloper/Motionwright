import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import type { Job } from '@shared/jobs'
import type { SessionEvent } from '@shared/session-events'
import { fakeElements, fakeOutputs, fakeSessionStore } from '../catalog/fakes'
import { SESSION_GONE, SessionGoneError, createContextFactory } from './tool-context'

function setup() {
  const store = fakeSessionStore()
  const blocks: ChatBlock[] = []
  const patches: { id: string; patch: Record<string, unknown> }[] = []
  const jobId = randomUUID()
  const event = {} as SessionEvent
  const specs: { sessionId: string }[] = []
  const factory = createContextFactory({
    dataDir: '/data',
    sessionDir: (id) => `/data/sessions/${id}`,
    loadSession: store.loadSession,
    updateState: store.updateState,
    chat: {
      add: async (_id, b) => (blocks.push(b), event),
      patch: async (_id, id, patch) => (patches.push({ id, patch }), event),
      read: async () => ({ blocks, lastSeq: 0 }),
    },
    outputs: fakeOutputs(),
    elements: fakeElements(),
    jobs: {
      enqueue: async (spec) => (
        specs.push(spec),
        {
          job: { id: jobId, sessionId: spec.sessionId } as Job,
          position: 2,
        }
      ),
      get: async () => undefined,
      list: async () => [],
      cancel: async () => ({}) as Job,
    },
    modulePath: async (id) => (id === 'ffmpeg' ? '/bin/ffmpeg' : undefined),
    now: () => 7,
  })
  return { factory, blocks, patches, specs, jobId, session: store.current }
}

const spec = (waitedOn: boolean) =>
  ({
    sessionId: 'other',
    lane: 'render',
    kind: 'video.render',
    payload: {},
    label: 'Rendering',
    waitedOn,
  }) as const

describe('spec 048 tool context', () => {
  it('AC-39 carries session, dirs, turn id, signal; emit/patchBlock/updateState go to chat and session', async () => {
    const { factory, blocks, patches, session } = setup()
    const s = session()
    const signal = new AbortController().signal
    const ctx = await factory(s.id, 'turn-9', signal)
    expect([ctx.session.id, ctx.sessionDir, ctx.dataDir, ctx.turnId, ctx.signal]).toEqual([
      s.id,
      `/data/sessions/${s.id}`,
      '/data',
      'turn-9',
      signal,
    ])
    const block = { type: 'text', id: 'b1', role: 'agent', text: 'hi', endedAt: 1 } as ChatBlock
    expect(await ctx.emit(block)).toBe('b1')
    await ctx.patchBlock('b1', { text: 'yo' })
    expect([blocks.length, patches]).toEqual([1, [{ id: 'b1', patch: { text: 'yo' } }]])
    await ctx.updateState({ notes: ['n'] })
    expect(ctx.session.state.notes).toEqual(['n'])
    expect(await ctx.modulePath('ffmpeg')).toBe('/bin/ffmpeg')
  })

  it('AC-40 enqueue posts a job block and adds waited jobs to waitingOn once', async () => {
    const { factory, blocks, jobId, session } = setup()
    const ctx = await factory(session().id, 't', new AbortController().signal)
    expect(await ctx.enqueue(spec(true))).toEqual({ jobId, position: 2 })
    expect(blocks[0]).toMatchObject({ type: 'job', jobId, lane: 'render', label: 'Rendering' })
    expect(session().state.waitingOn).toEqual([jobId])
    await ctx.enqueue(spec(true))
    expect(session().state.waitingOn).toEqual([jobId])
  })

  it('AC-40 a job not waited on is posted but not added to waitingOn; sessionId is forced', async () => {
    const { factory, blocks, specs, session } = setup()
    const s = session()
    const ctx = await factory(s.id, 't', new AbortController().signal)
    await ctx.enqueue(spec(false))
    expect(specs.map((x) => x.sessionId)).toEqual([s.id])
    expect(blocks).toHaveLength(1)
    expect(session().state.waitingOn).toEqual([])
  })

  it('AC-39 a deleted session rejects with SessionGoneError ("This session no longer exists.")', async () => {
    const { factory } = setup()
    const made = factory(randomUUID(), 't', new AbortController().signal)
    await expect(made).rejects.toBeInstanceOf(SessionGoneError)
    await expect(made).rejects.toThrow(SESSION_GONE)
  })
})
