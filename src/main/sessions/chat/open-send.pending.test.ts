import { beforeEach, describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import type { Session } from '@shared/sessions'
import { blocks, fakeBus, fakeChatLog, fakeElements, fakeTurns, tmpData } from '../fakes'
import { createSessionStore, type SessionStore } from '../store'
import { SessionErrors } from '../types'
import { createChatService } from './service'

let store: SessionStore
let session: Session
let bus: ReturnType<typeof fakeBus>
let log: ReturnType<typeof fakeChatLog>
let turns: ReturnType<typeof fakeTurns>
let running: Set<string>
let known: Set<string>
let goneImages: Set<string>
const chat = () =>
  createChatService({
    store,
    turns,
    chat: log,
    bus,
    elements: fakeElements(known),
    images: async (_sid, ids) => {
      if (ids.some((i) => goneImages.has(i))) throw new Error('An attached image is gone.')
    },
  })
/** Saved lastSeq per session, as `lastSeqSync` reads it from chat.ndjson; the bus continues from it. */
const savedSeqs = new Map<string, number>()
const seed = async (list: ChatBlock[]) => {
  log.seed(session.id, list)
  savedSeqs.set(session.id, list.length)
}
beforeEach(async () => {
  store = createSessionStore(await tmpData())
  session = await store.create('S')
  savedSeqs.clear()
  bus = fakeBus((id) => savedSeqs.get(id) ?? 0)
  log = fakeChatLog(bus)
  running = new Set()
  turns = fakeTurns(running)
  known = new Set(['el1'])
  goneImages = new Set()
})

describe('AC-23 chat:open', () => {
  it('AC-23 returns the ChatLog blocks and lastSeq, the last queue and the running flag', async () => {
    await seed([blocks.userText('u1', 'hi'), blocks.agentText('a1', 'yo')])
    const item = { id: 'm1', text: 'next', at: 1, mode: 'queue' as const }
    bus.queues.set(session.id, [item])
    running.add(session.id)
    expect(await chat().open(session.id)).toEqual({
      blocks: [blocks.userText('u1', 'hi'), blocks.agentText('a1', 'yo')],
      lastSeq: 2,
      queue: [item],
      isRunning: true,
    })
  })
  it('AC-23 lastSeq includes live-only events, so the next live event is no gap (no reload loop)', async () => {
    await seed([blocks.userText('u1', 'hi'), blocks.agentText('a1', '')])
    for (let i = 0; i < 5; i++)
      bus.session({
        sessionId: session.id,
        type: 'patch',
        id: 'a1',
        patch: { text: 'x'.repeat(i) },
        transient: true,
      })
    const opened = await chat().open(session.id)
    expect(opened.lastSeq).toBe(7)
    const next = bus.session({ sessionId: session.id, type: 'status', status: 'working' })
    expect(next.seq).toBe(opened.lastSeq + 1)
  })
  it('AC-23 refuses an unknown session', async () => {
    await expect(chat().open(crypto.randomUUID())).rejects.toThrow(SessionErrors.missing)
  })
})

describe('AC-28 unknown sessions', () => {
  it('AC-28 cancel, cancelQueued and retry refuse an unknown session without calling the TurnRunner', async () => {
    const gone = crypto.randomUUID()
    await expect(chat().cancel(gone)).rejects.toThrow(SessionErrors.missing)
    await expect(chat().cancelQueued(gone, 'q1')).rejects.toThrow(SessionErrors.missing)
    await expect(chat().retry(gone)).rejects.toThrow(SessionErrors.missing)
    expect(turns.calls).toEqual([])
  })
})

describe('AC-24 send text', () => {
  it('AC-24 passes text, images and mentions to the TurnRunner with the mode', async () => {
    const mentions = [{ id: 'el1', kind: 'logo' as const, name: 'brand' }]
    const img = crypto.randomUUID()
    await chat().send(
      session.id,
      { kind: 'text', text: 'Use @brand', attachments: [img], mentions },
      'interrupt',
    )
    expect(turns.calls).toEqual([
      {
        op: 'send',
        sessionId: session.id,
        args: [{ text: 'Use @brand', imageIds: [img], mentions }, 'interrupt'],
      },
    ])
  })
  it('AC-24 refuses unknown or repeated mentions without starting a turn', async () => {
    const m = { id: 'gone', kind: 'image' as const, name: 'x' }
    await expect(
      chat().send(session.id, { kind: 'text', text: 'a', mentions: [m] }, 'queue'),
    ).rejects.toThrow(SessionErrors.badMention)
    const k = { id: 'el1', kind: 'image' as const, name: 'x' }
    await expect(
      chat().send(session.id, { kind: 'text', text: 'a', mentions: [k, k] }, 'queue'),
    ).rejects.toThrow(SessionErrors.duplicateMention)
    expect(turns.calls).toEqual([])
  })
  it('AC-24 refuses a message whose attached image is gone', async () => {
    const img = crypto.randomUUID()
    goneImages.add(img)
    await expect(
      chat().send(session.id, { kind: 'text', text: 'a', attachments: [img] }, 'queue'),
    ).rejects.toThrow('An attached image is gone.')
    expect(turns.calls).toEqual([])
  })
  it('AC-24 refuses an unknown session', async () => {
    await expect(
      chat().send(crypto.randomUUID(), { kind: 'text', text: 'a' }, 'queue'),
    ).rejects.toThrow(SessionErrors.missing)
  })
})
