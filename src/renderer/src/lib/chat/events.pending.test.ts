import { describe, expect, it } from 'vitest'
import { applyBuffered, applySessionEvent, fromOpened, type ChatViewState } from './events'
import { OTHER, SID, blockEvent, patchEvent, text } from './fixtures'

const opened = (lastSeq = 2): ChatViewState =>
  fromOpened(SID, 'idle', {
    blocks: [text('u1', 'user', 'hi'), text('a1', 'agent', '')],
    lastSeq,
    queue: [],
    isRunning: false,
  })

describe('AC-37 apply session events', () => {
  it('AC-37 applies the next block and moves lastSeq', () => {
    const { state, reload } = applySessionEvent(opened(), blockEvent(3, text('u2', 'user', 'more')))
    expect(reload).toBe(false)
    expect(state.blocks.map((b) => b.id)).toEqual(['u1', 'a1', 'u2'])
    expect(state.lastSeq).toBe(3)
  })
  it('AC-37 ignores other sessions and duplicates (seq ≤ lastSeq)', () => {
    const s = opened()
    expect(applySessionEvent(s, blockEvent(3, text('x', 'user', 'x'), OTHER))).toEqual({
      state: s,
      reload: false,
    })
    expect(applySessionEvent(s, blockEvent(2, text('x', 'user', 'x')))).toEqual({
      state: s,
      reload: false,
    })
  })
  it('AC-37 after open with lastSeq = bus seq, the next live event applies without reload (no loop)', () => {
    const s = opened(7)
    const r = applySessionEvent(s, { sessionId: SID, seq: 8, type: 'status', status: 'working' })
    expect(r.reload).toBe(false)
    expect(r.state.lastSeq).toBe(8)
  })
  it('AC-37 a gap asks for a reload and leaves the state alone', () => {
    const s = opened()
    expect(applySessionEvent(s, blockEvent(5, text('x', 'user', 'x')))).toEqual({
      state: s,
      reload: true,
    })
  })
  it('AC-37 a block id already shown is not added twice', () => {
    const { state } = applySessionEvent(opened(), blockEvent(3, text('u1', 'user', 'hi')))
    expect(state.blocks).toHaveLength(2)
    expect(state.lastSeq).toBe(3)
  })
  it('AC-37 patches merge only into valid blocks', () => {
    const ok = applySessionEvent(opened(), patchEvent(3, 'a1', { text: 'Hello' })).state
    expect(ok.blocks[1]).toMatchObject({ text: 'Hello' })
    const bad = applySessionEvent(opened(), patchEvent(3, 'a1', { role: 'robot' })).state
    expect(bad.blocks[1]).toMatchObject({ role: 'agent' })
  })
  it('AC-37 status and queue events update the live state', () => {
    let s = applySessionEvent(opened(), {
      sessionId: SID,
      seq: 3,
      type: 'status',
      status: 'working',
      activity: { kind: 'tool', label: 'Rendering', queued: 1 },
    }).state
    expect(s).toMatchObject({ status: 'working', activity: { label: 'Rendering' } })
    const item = { id: 'm1', text: 'next', at: 1, mode: 'queue' as const }
    s = applySessionEvent(s, {
      sessionId: SID,
      seq: 4,
      type: 'queue',
      change: { op: 'queued', item, at: 1, queue: [item] },
    }).state
    expect(s.queue).toEqual([item])
    s = applySessionEvent(s, { sessionId: SID, seq: 5, type: 'status', status: 'done' }).state
    expect(s.activity).toBeUndefined()
  })
})

describe('AC-38 open then buffered events', () => {
  it('AC-38 fromOpened copies the open result', () => {
    expect(opened()).toMatchObject({
      sessionId: SID,
      lastSeq: 2,
      status: 'idle',
      isRunning: false,
      queue: [],
    })
  })
  it('AC-38 drops buffered events ≤ lastSeq and applies the rest in seq order', () => {
    const buffered = [
      blockEvent(4, text('u3', 'user', 'c')),
      blockEvent(2, text('a1', 'agent', '')),
      blockEvent(3, text('u2', 'user', 'b')),
    ]
    const { state, reload } = applyBuffered(opened(), buffered)
    expect(reload).toBe(false)
    expect(state.blocks.map((b) => b.id)).toEqual(['u1', 'a1', 'u2', 'u3'])
    expect(state.lastSeq).toBe(4)
  })
  it('AC-38 a gap in the buffer asks for a reload', () => {
    expect(applyBuffered(opened(), [blockEvent(6, text('z', 'user', 'z'))]).reload).toBe(true)
  })
})
