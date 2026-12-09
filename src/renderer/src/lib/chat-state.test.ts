import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import type { ChatEvent } from '@shared/chat'
import textSample from '../../../../specs/features/024-samples/chat-events-text.json'
import toolsSample from '../../../../specs/features/024-samples/chat-events-tools.json'
import { applyChatEvent, emptyChat } from './chat-state'
import type { ChatState } from './chat-state'

const gid = '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f'
const text = (id: string): MessageBlock => ({ type: 'text', id, role: 'agent', text: id })
const state = (blocks: MessageBlock[] = []): ChatState => ({ ...emptyChat, blocks })

/** Events the main process really emits for the CLI sample in specs/features/024-samples (spec 024). */
const sample = (name: 'text' | 'tools'): ChatEvent[] =>
  (name === 'text' ? textSample : toolsSample) as ChatEvent[]
const fold = (events: ChatEvent[], from = emptyChat): ChatState =>
  events.reduce((s, e) => applyChatEvent(s, e, gid), from)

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
  it('ignores events for another generation', () => {
    const other = '00000000-0000-4000-8000-000000000000'
    expect(
      applyChatEvent(state(), { type: 'block', generationId: other, block: text('a') }, gid).blocks,
    ).toHaveLength(0)
  })
  it('keeps the queue the main process reports, whole each time', () => {
    const item = { id: 'q1', text: 'next', at: 5, mode: 'queue' as const }
    const queued = applyChatEvent(
      emptyChat,
      { type: 'queue', generationId: gid, change: { op: 'queued', item, at: 5, queue: [item] } },
      gid,
    )
    expect(queued.queue).toEqual([item])
    const gone = applyChatEvent(
      queued,
      { type: 'queue', generationId: gid, change: { op: 'dequeued', item, at: 9, queue: [] } },
      gid,
    )
    expect(gone.queue).toEqual([])
  })
  it('does not apply a patch that would break the block', () => {
    const next = applyChatEvent(
      state([text('a')]),
      { type: 'patch', generationId: gid, id: 'a', patch: { text: 5 } },
      gid,
    )
    expect(next.blocks[0]).toMatchObject({ text: 'a' })
  })
})

describe('status events', () => {
  const status = (e: Partial<Extract<ChatEvent, { type: 'status' }>>): ChatEvent =>
    ({ type: 'status', generationId: gid, status: 'thinking', ...e }) as ChatEvent
  it('keeps the turn clock and activity across events that omit them, and clears activity when idle', () => {
    let s = fold([status({ activity: { kind: 'thinking', queued: 0 }, turn: { startedAt: 100 } })])
    s = fold([status({ activity: { kind: 'writing', queued: 1 } })], s)
    expect(s).toMatchObject({
      status: 'thinking',
      activity: { kind: 'writing', queued: 1 },
      turn: { startedAt: 100 },
    })
    s = fold([status({ status: 'idle', turn: { startedAt: 100, endedAt: 900 } })], s)
    expect(s).toMatchObject({
      status: 'idle',
      activity: undefined,
      turn: { startedAt: 100, endedAt: 900 },
    })
  })
})

describe('a streamed reply (real CLI sample)', () => {
  const events = sample('text')
  it('grows the same block with the whole text so far, then saves it finished', () => {
    const texts: string[] = []
    let s = emptyChat
    for (const e of events) {
      s = applyChatEvent(s, e, gid)
      const b = s.blocks[0]
      if (b?.type === 'text' && b.text !== texts.at(-1)) texts.push(b.text)
    }
    expect(s.blocks).toHaveLength(1)
    expect(texts.length).toBeGreaterThan(3)
    texts.slice(1).forEach((t, i) => expect(t.startsWith(texts[i] ?? '')).toBe(true))
    expect(s.blocks[0]).toMatchObject({ role: 'agent', streaming: false })
    expect(s.blocks[0]).toHaveProperty('endedAt')
    expect(s.activity).toMatchObject({ kind: 'writing' })
  })
  it('is streaming only until the closing patch', () => {
    const open = fold(events.slice(0, 4))
    expect(open.blocks[0]).toMatchObject({ streaming: true })
  })
})

describe('thinking, a tool call and an answer (real shapes)', () => {
  const events = sample('tools')
  const end: ChatEvent[] = [
    {
      type: 'block',
      generationId: gid,
      block: {
        type: 'turn',
        id: 'turn1',
        at: 1,
        startedAt: 1_780_000_000_000,
        endedAt: 1_780_000_005_600,
        state: 'done',
      },
    },
    {
      type: 'status',
      generationId: gid,
      status: 'idle',
      turn: { startedAt: 1_780_000_000_000, endedAt: 1_780_000_005_600 },
    },
  ]
  it('keeps a hidden thinking block empty and finished', () => {
    expect(fold(events).blocks[0]).toMatchObject({ type: 'thinking', text: '', streaming: false })
  })
  it('runs the tool call to done with its detail, result and end time', () => {
    const running = fold(
      events.filter((e) => e.type !== 'patch' || !('state' in e.patch)).slice(0, 8),
    )
    expect(running.blocks.find((b) => b.type === 'tool-call')).toMatchObject({ state: 'running' })
    expect(fold(events).blocks.find((b) => b.type === 'tool-call')).toMatchObject({
      state: 'done',
      detail: 'kinetic type',
      result: '3 results',
      endedAt: expect.any(Number),
    })
  })
  it('ends with the saved turn block and an idle status carrying the clock', () => {
    const s = fold([...events, ...end])
    expect(s.blocks.at(-1)).toMatchObject({ type: 'turn', state: 'done' })
    expect(s).toMatchObject({ status: 'idle', turn: { endedAt: 1_780_000_005_600 } })
  })
})
