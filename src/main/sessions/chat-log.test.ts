import { describe, expect, it } from 'vitest'
import type { SessionEvent } from '@shared/session-events'
import { readFile } from 'node:fs/promises'
import { appendChatLog, chatLogPath, createChatLog, foldChatLog, lastSeqSync } from './chat-log'
import { blocks, fakeBus, line, tmpData } from './fakes'

const sid = crypto.randomUUID()
const ev = (seq: number, e: Record<string, unknown>): SessionEvent =>
  ({ sessionId: sid, seq, ...e }) as SessionEvent

describe('AC-23 fold chat.ndjson', () => {
  it('AC-23 keeps blocks in order and merges patches', () => {
    const text =
      line(ev(1, { type: 'block', block: blocks.userText('u1', 'hi') })) +
      line(ev(2, { type: 'block', block: blocks.agentText('a1', '') })) +
      line(ev(3, { type: 'patch', id: 'a1', patch: { text: 'Hello', streaming: false } }))
    const { blocks: out, lastSeq } = foldChatLog(text)
    expect(out.map((b) => b.id)).toEqual(['u1', 'a1'])
    expect(out[1]).toMatchObject({ text: 'Hello', streaming: false })
    expect(lastSeq).toBe(3)
  })
  it('AC-23 skips corrupt lines, unknown ids, invalid merges and repeated block ids', () => {
    const text =
      line(ev(1, { type: 'block', block: blocks.userText('u1', 'hi') })) +
      '{"broken\n' +
      line(ev(2, { type: 'patch', id: 'nope', patch: { text: 'x' } })) +
      line(ev(3, { type: 'patch', id: 'u1', patch: { role: 'robot' } })) +
      line(ev(4, { type: 'block', block: blocks.userText('u1', 'again') })) +
      '{"sessionId":"' +
      sid +
      '","seq":5,"type":"blo'
    const { blocks: out, lastSeq } = foldChatLog(text)
    expect(out).toEqual([blocks.userText('u1', 'hi')])
    expect(lastSeq).toBe(4)
  })
  it('AC-23 an empty log is an empty chat with lastSeq 0', () => {
    expect(foldChatLog('')).toEqual({ blocks: [], lastSeq: 0 })
  })
})

describe('AC-21 log files', () => {
  it('AC-21 append writes lines that lastSeqSync and fold read back', async () => {
    const data = await tmpData()
    expect(chatLogPath(data, sid)).toBe(`${data}/sessions/${sid}/chat.ndjson`)
    expect(lastSeqSync(data, sid)).toBe(0)
    await appendChatLog(data, sid, [
      ev(1, { type: 'block', block: blocks.userText('u1', 'hi') }) as never,
      ev(2, { type: 'patch', id: 'u1', patch: { text: 'hey' } }) as never,
    ])
    expect(lastSeqSync(data, sid)).toBe(2)
    expect(foldChatLog(await readFile(chatLogPath(data, sid), 'utf8')).blocks).toEqual([
      blocks.userText('u1', 'hey'),
    ])
  })
})

describe('AC-20 ChatLog port', () => {
  it('AC-20 add and patch push through the bus and are saved in seq order', async () => {
    const data = await tmpData()
    const bus = fakeBus()
    const log = createChatLog({ dataDir: data, bus })
    const added = await log.add(sid, blocks.agentText('a1', ''))
    await log.patch(sid, 'a1', { text: 'Hello', streaming: false })
    expect(added).toMatchObject({ seq: 1, type: 'block' })
    expect(bus.events.map((e) => e.seq)).toEqual([1, 2])
    expect(await log.read(sid)).toEqual({
      blocks: [{ ...blocks.agentText('a1', ''), text: 'Hello', streaming: false }],
      lastSeq: 2,
    })
  })
  it('AC-20 a transient patch is pushed but never saved', async () => {
    const data = await tmpData()
    const bus = fakeBus()
    const log = createChatLog({ dataDir: data, bus })
    await log.add(sid, blocks.agentText('a1', ''))
    const live = await log.patch(sid, 'a1', { text: 'Hel' }, { transient: true })
    expect(live).toMatchObject({ seq: 2, type: 'patch', transient: true })
    expect(await log.read(sid)).toEqual({ blocks: [blocks.agentText('a1', '')], lastSeq: 1 })
  })
  it('AC-20 reading a session without a log is an empty chat', async () => {
    const log = createChatLog({ dataDir: await tmpData(), bus: fakeBus() })
    expect(await log.read(sid)).toEqual({ blocks: [], lastSeq: 0 })
  })
})
