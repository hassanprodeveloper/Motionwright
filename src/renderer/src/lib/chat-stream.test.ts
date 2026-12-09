import { describe, expect, it } from 'vitest'
import type { ChatState } from './chat-state'
import { applyStreamEvent, coalesceDeltas } from './chat-stream'

const gid = '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f'
const other = '4f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f'
const empty: ChatState = { blocks: [], status: 'thinking' }
const delta = (id: string, text: string, generationId = gid) => ({
  type: 'delta',
  generationId,
  id,
  text,
})

describe('applyStreamEvent', () => {
  it('creates an agent text block from the first delta and appends the rest', () => {
    const a = applyStreamEvent(empty, delta('t', 'Hel'), gid)
    const b = applyStreamEvent(a, delta('t', 'lo'), gid)
    expect(b.blocks).toEqual([{ type: 'text', id: 't', role: 'agent', text: 'Hello' }])
  })
  it('streams into a thinking block and marks it done with a patch', () => {
    let s = applyStreamEvent(
      empty,
      { type: 'stream-block', generationId: gid, block: { type: 'thinking', id: 'k', text: '' } },
      gid,
    )
    s = applyStreamEvent(s, delta('k', 'Let me think'), gid)
    s = applyStreamEvent(
      s,
      { type: 'stream-patch', generationId: gid, id: 'k', patch: { isDone: true } },
      gid,
    )
    expect(s.blocks[0]).toMatchObject({
      type: 'thinking',
      id: 'k',
      text: 'Let me think',
      isDone: true,
    })
  })
  it('runs a tool from running to done with its result', () => {
    let s = applyStreamEvent(
      empty,
      {
        type: 'stream-block',
        generationId: gid,
        block: { type: 'tool', id: 'x', name: 'web_search', input: { q: 'a' }, state: 'running' },
      },
      gid,
    )
    s = applyStreamEvent(
      s,
      { type: 'stream-patch', generationId: gid, id: 'x', patch: { state: 'done', result: 'ok' } },
      gid,
    )
    expect(s.blocks[0]).toMatchObject({ state: 'done', result: 'ok', input: { q: 'a' } })
  })
  it('ignores unknown event types, other generations and invalid patches', () => {
    expect(applyStreamEvent(empty, { type: 'future-thing', generationId: gid }, gid)).toBe(empty)
    expect(applyStreamEvent(empty, delta('t', 'x', other), gid)).toBe(empty)
    const s = applyStreamEvent(
      empty,
      {
        type: 'stream-block',
        generationId: gid,
        block: { type: 'tool', id: 'x', name: 'n', state: 'running' },
      },
      gid,
    )
    const bad = applyStreamEvent(
      s,
      { type: 'stream-patch', generationId: gid, id: 'x', patch: { state: 'exploded' } },
      gid,
    )
    expect(bad.blocks[0]).toMatchObject({ state: 'running' })
  })
  it('does not add a stream block twice', () => {
    const ev = {
      type: 'stream-block',
      generationId: gid,
      block: { type: 'thinking', id: 'k', text: '' },
    }
    const once = applyStreamEvent(empty, ev, gid)
    expect(applyStreamEvent(once, ev, gid).blocks).toHaveLength(1)
  })
})

describe('coalesceDeltas', () => {
  it('joins neighbouring deltas of one block and keeps order around other events', () => {
    const status = { type: 'status', generationId: gid, status: 'idle' }
    const out = coalesceDeltas([
      delta('a', 'x'),
      delta('a', 'y'),
      status,
      delta('a', 'z'),
      delta('b', '1'),
    ])
    expect(out).toEqual([delta('a', 'xy'), status, delta('a', 'z'), delta('b', '1')])
  })
})
