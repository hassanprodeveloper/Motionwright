import { describe, expect, it } from 'vitest'
import type { Job } from '@shared/jobs'
import type { Output } from '@shared/outputs'
import type { ChatBlock } from '@shared/chat-blocks'
import { createOutputBlocks } from './output-blocks'

const SID = '11111111-1111-4111-8111-111111111111'
const OID = '22222222-2222-4222-8222-222222222222'
const out = { id: OID, kind: 'image', title: 'LinkedIn post' } as Output
const job = (status: Job['status'], handles = [{ outputId: OID, versionId: 'v2' }]): Job =>
  ({ sessionId: SID, status, result: { summary: 'ok', handles } }) as Job

function setup(existing: ChatBlock[] = []) {
  const added: ChatBlock[] = []
  const post = createOutputBlocks({
    chat: {
      add: async (_s, b) => {
        added.push(b)
        return {} as never
      },
      read: async () => ({ blocks: [...existing, ...added], lastSeq: 0 }),
    },
    getOutput: async () => out,
    now: () => 5,
    newId: () => 'b1',
  })
  return { post, added }
}

describe('output chat blocks', () => {
  it('posts an output block for each version a finished job made', async () => {
    const { post, added } = setup()
    await post(job('done'))
    expect(added).toEqual([
      {
        type: 'output',
        at: 5,
        id: 'b1',
        outputId: OID,
        versionId: 'v2',
        kind: 'image',
        title: 'LinkedIn post',
      },
    ])
  })
  it('adds nothing for a running or failed job', async () => {
    const { post, added } = setup()
    await post(job('running'))
    await post(job('failed'))
    expect(added).toEqual([])
  })
  it('does not post the same version twice', async () => {
    const { post, added } = setup()
    await Promise.all([post(job('done')), post(job('done'))])
    expect(added).toHaveLength(1)
  })
})
