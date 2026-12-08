import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import type { ChatEvent } from '@shared/chat'
import { applyChatEvent } from './chat-state'

const gid = '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f'
const text = (id: string): MessageBlock => ({ type: 'text', id, role: 'agent', text: id })
const state = (blocks: MessageBlock[] = []) => ({ blocks, status: 'idle' as const })

describe('applyChatEvent', () => {
  it('appends a new block and ignores a duplicate id', () => {
    const ev: ChatEvent = { type: 'block', generationId: gid, block: text('a') }
    const once = applyChatEvent(state(), ev, gid)
    expect(once.blocks).toHaveLength(1)
    expect(applyChatEvent(once, ev, gid).blocks).toHaveLength(1)
  })
  it('patches a block by id', () => {
    const plan: MessageBlock = {
      type: 'plan',
      id: 'p',
      title: 't',
      summary: 's',
      steps: [{ title: 'x' }],
    }
    const next = applyChatEvent(
      state([plan]),
      { type: 'patch', generationId: gid, id: 'p', patch: { decision: 'approved' } },
      gid,
    )
    expect(next.blocks[0]).toMatchObject({ decision: 'approved' })
  })
  it('tracks thinking status', () => {
    expect(
      applyChatEvent(state(), { type: 'status', generationId: gid, status: 'thinking' }, gid)
        .status,
    ).toBe('thinking')
  })
  it('ignores events for another generation', () => {
    const other = '00000000-0000-4000-8000-000000000000'
    expect(
      applyChatEvent(state(), { type: 'block', generationId: other, block: text('a') }, gid).blocks,
    ).toHaveLength(0)
  })
})
