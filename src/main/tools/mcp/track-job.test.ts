import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import type { SessionEvent } from '@shared/session-events'
import { fakeSessionStore } from '../catalog/fakes'
import { createJobTracker } from './track-job'

function setup() {
  const store = fakeSessionStore()
  const blocks: ChatBlock[] = []
  const trackJob = createJobTracker({
    loadSession: store.loadSession,
    updateState: store.updateState,
    chat: { add: async (_id, b) => (blocks.push(b), {} as SessionEvent) },
    now: () => 5,
    newId: () => 'blk-1',
  })
  return { trackJob, blocks, session: store.current, kinds: store.kinds }
}

describe('spec 048 trackJob', () => {
  it('AC-41 posts the job block and adds a waited job to waitingOn once', async () => {
    const { trackJob, blocks, session } = setup()
    const job = { id: randomUUID(), lane: 'render', label: 'Rendering', waitedOn: true } as const
    await trackJob(session().id, job)
    await trackJob(session().id, job)
    expect(blocks[0]).toEqual({
      type: 'job',
      at: 5,
      id: 'blk-1',
      jobId: job.id,
      lane: 'render',
      label: 'Rendering',
    })
    expect(session().state.waitingOn).toEqual([job.id])
  })

  it('AC-41 a job nobody waits on gets a block but no waitingOn entry', async () => {
    const { trackJob, blocks, session } = setup()
    await trackJob(session().id, {
      id: randomUUID(),
      lane: 'audio',
      label: 'Voice',
      waitedOn: false,
    })
    expect(blocks).toHaveLength(1)
    expect(session().state.waitingOn).toEqual([])
  })

  it('AC-41 parallel tracks keep both job ids (function-form update under the store lock)', async () => {
    const { trackJob, session, kinds } = setup()
    const a = { id: randomUUID(), lane: 'render', label: 'A', waitedOn: true } as const
    const b = { id: randomUUID(), lane: 'audio', label: 'B', waitedOn: true } as const
    await Promise.all([trackJob(session().id, a), trackJob(session().id, b)])
    expect([...session().state.waitingOn].sort()).toEqual([a.id, b.id].sort())
    expect(kinds.every((k) => k === 'function')).toBe(true)
  })

  it('AC-41 a deleted session is a no-op: no block, no state write, no throw', async () => {
    const { trackJob, blocks, kinds } = setup()
    const job = { id: randomUUID(), lane: 'render', label: 'Gone', waitedOn: true } as const
    await expect(trackJob(randomUUID(), job)).resolves.toBeUndefined()
    expect(blocks).toEqual([])
    expect(kinds).toEqual([])
  })
})
