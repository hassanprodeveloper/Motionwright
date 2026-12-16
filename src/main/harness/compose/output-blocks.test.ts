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
  it('adds nothing for a running or cancelled job', async () => {
    const { post, added } = setup()
    await post(job('running'))
    await post(job('cancelled'))
    expect(added).toEqual([])
  })
  it('does not post the same version twice', async () => {
    const { post, added } = setup()
    await Promise.all([post(job('done')), post(job('done'))])
    expect(added).toHaveLength(1)
  })
})

describe('problem card on failure', () => {
  it('posts one problem block with the job error and does not repeat it', async () => {
    const { post, added } = setup()
    const failed = {
      ...job('failed', []),
      id: '33333333-3333-4333-8333-333333333333',
      label: 'Voiceover',
      error: 'Engine crashed',
    } as Job
    await post(failed)
    await post(failed)
    expect(added).toHaveLength(1)
    expect(added[0]).toMatchObject({
      type: 'problem',
      title: 'Voiceover did not finish',
      detail: 'Engine crashed',
      canRetry: true,
    })
  })
})
