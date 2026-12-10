import { beforeEach, describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import { blocks, fakeBus, fakeChatLog, steppingClock, tmpData } from './fakes'
import { createChatReaders } from './readers'
import { createSessionStore, type SessionStore } from './store'

let store: SessionStore
let bus: ReturnType<typeof fakeBus>
let log: ReturnType<typeof fakeChatLog>
const readers = () => createChatReaders({ store, chat: log })
beforeEach(async () => {
  store = createSessionStore(await tmpData(), steppingClock())
  bus = fakeBus()
  log = fakeChatLog(bus)
})

const img = '55555555-5555-4555-8555-555555555555'
const withExtras = (id: string, extras: Partial<Extract<ChatBlock, { type: 'text' }>>): ChatBlock =>
  ({ ...blocks.userText(id, 'look @logo'), ...extras }) as ChatBlock

describe('AC-44 markRemoved', () => {
  it('AC-44 patches (saved) only the output blocks of the listed versions', async () => {
    const s = await store.create('S')
    const v1 = blocks.output('o1')
    if (v1.type !== 'output') throw new Error('fixture')
    const v2 = { ...v1, id: 'o2', versionId: 'v2' }
    const other = { ...v1, id: 'o3', outputId: crypto.randomUUID(), versionId: 'v2' }
    log.seed(s.id, [v1, v2, other])
    await readers().markRemoved({ sessionId: s.id, outputId: v1.outputId }, ['v2'], true)
    expect(bus.events).toEqual([
      expect.objectContaining({ type: 'patch', id: 'o2', patch: { removed: true } }),
    ])
    expect(bus.events[0]).not.toHaveProperty('transient')
  })
})

describe('AC-45 mentionCounts', () => {
  it('AC-45 counts sent user messages mentioning each element, across sessions', async () => {
    const a = await store.create('A')
    const b = await store.create('B')
    const m = (id: string) => ({ id, kind: 'logo' as const, name: 'logo' })
    log.seed(a.id, [withExtras('u1', { mentions: [m('e1')] })])
    log.seed(b.id, [
      withExtras('u2', { mentions: [m('e1'), m('e2')] }),
      withExtras('u3', { mentions: [m('e2'), m('e2')] }),
      blocks.agentText('a1', '@e9'),
    ])
    const counts = await readers().mentionCounts()
    expect(Object.fromEntries(counts)).toEqual({ e1: 2, e2: 2 })
  })
})

describe('AC-46 isSent', () => {
  it('AC-46 true only when a user message of that session carries the attachment', async () => {
    const a = await store.create('A')
    const b = await store.create('B')
    const ref = {
      id: img,
      name: 'photo.png',
      mime: 'image/png' as const,
      bytes: 10,
      width: 1,
      height: 1,
      sha256: 'a'.repeat(64),
      file: `attachments/${img}.png`,
      source: 'upload' as const,
    }
    log.seed(a.id, [withExtras('u1', { attachments: [ref] as never })])
    expect(await readers().isSent(a.id, img)).toBe(true)
    expect(await readers().isSent(b.id, img)).toBe(false)
  })
})

describe('AC-47 logs', () => {
  it('AC-47 one session or all (newest activity first), with title and blocks', async () => {
    const a = await store.create('A')
    const b = await store.create('B')
    log.seed(a.id, [blocks.userText('u1', 'hi')])
    expect(await readers().logs(a.id)).toEqual([
      { id: a.id, title: 'A', blocks: [blocks.userText('u1', 'hi')] },
    ])
    expect((await readers().logs()).map((l) => l.id)).toEqual([b.id, a.id])
  })
})
