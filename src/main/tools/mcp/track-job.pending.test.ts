import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import type { Session } from '@shared/sessions'
import type { SessionEvent } from '@shared/session-events'
import { fakeSession } from '../catalog/fakes'
import { createJobTracker } from './track-job'

function setup() {
  let session: Session = fakeSession()
  const blocks: ChatBlock[] = []
  const trackJob = createJobTracker({
    loadSession: async () => session,
    updateState: async (_id, patch) =>
      (session = { ...session, state: { ...session.state, ...patch } }),
    chat: { add: async (_id, b) => (blocks.push(b), {} as SessionEvent) },
    now: () => 5,
    newId: () => 'blk-1',
  })
  return { trackJob, blocks, session: () => session }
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
})
