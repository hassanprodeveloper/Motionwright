import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import type { ChatEvent } from '@shared/chat'
import { applyChatEvent } from './chat-state'
import type { ChatState } from './chat-state'
import { applyStreamEvent } from './chat-stream'

const gid = '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f'
const empty: ChatState = { blocks: [], status: 'idle' }
const text = (id: string): MessageBlock => ({ type: 'text', id, role: 'agent', text: id })
const status = (s: 'idle' | 'thinking', at?: number) =>
  ({ type: 'status', generationId: gid, status: s, at }) as unknown as ChatEvent
const tool = (state: 'running' | 'done') => ({ type: 'tool', id: 'x', name: 'n', state })

describe('run and arrival times', () => {
  it('opens a run on thinking and closes it on idle', () => {
    let s = applyChatEvent(empty, status('thinking'), gid, 1000)
    expect(s.runs).toEqual([{ start: 1000 }])
    s = applyChatEvent(s, status('thinking'), gid, 1500)
    expect(s.runs).toEqual([{ start: 1000 }])
    s = applyChatEvent(s, status('idle', 5000), gid, 9999)
    expect(s.runs).toEqual([{ start: 1000, end: 5000 }])
  })
  it('records when a block first appeared', () => {
    const ev: ChatEvent = { type: 'block', generationId: gid, block: text('a') }
    expect(applyChatEvent(empty, ev, gid, 42).seenAt).toEqual({ a: 42 })
  })
})

describe('step times', () => {
  it('stamps start on arrival and end when the step finishes', () => {
    let s = applyStreamEvent(
      empty,
      { type: 'stream-block', generationId: gid, block: tool('running') },
      gid,
      1000,
    )
    expect(s.blocks[0]).toMatchObject({ startedAt: 1000 })
    s = applyStreamEvent(
      s,
      { type: 'stream-patch', generationId: gid, id: 'x', patch: { state: 'done' } },
      gid,
      4000,
    )
    expect(s.blocks[0]).toMatchObject({ startedAt: 1000, endedAt: 4000 })
    expect(s.seenAt).toEqual({ x: 1000 })
  })
  it('keeps times the sender gave', () => {
    const block = { ...tool('running'), startedAt: 5 }
    const s = applyStreamEvent(
      empty,
      { type: 'stream-block', generationId: gid, at: 7, block },
      gid,
      1000,
    )
    expect(s.blocks[0]).toMatchObject({ startedAt: 5 })
    expect(s.seenAt).toEqual({ x: 7 })
  })
})
