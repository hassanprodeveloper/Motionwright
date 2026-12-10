import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SessionSummary } from '@shared/sessions'
import { blocks, job, tmpData } from '../sessions/fakes'
import { createEventBus, type Push } from './events'

type Pushed = { event: string; payload: unknown }
let data: string
let pushed: Pushed[]
let listCalls: number
let saved: Map<string, number>
const summaries: SessionSummary[] = []
const push: Push = (event, payload) => void pushed.push({ event, payload })
const bus = () =>
  createEventBus({
    savedSeq: (sid) => saved.get(sid) ?? 0,
    push,
    summaries: async () => (listCalls++, summaries),
  })
const a = crypto.randomUUID()
const b = crypto.randomUUID()
beforeEach(async () => {
  data = await tmpData()
  pushed = []
  listCalls = 0
  saved = new Map()
})

describe('AC-19 seq', () => {
  it('AC-19 starts at 1 and rises by one per session, independently', () => {
    const bs = bus()
    const seqs = [
      bs.session({ sessionId: a, type: 'block', block: blocks.userText('1', 'x') }).seq,
      bs.session({ sessionId: a, type: 'status', status: 'working' }).seq,
      bs.session({ sessionId: b, type: 'status', status: 'working' }).seq,
      bs.session({ sessionId: a, type: 'patch', id: '1', patch: { text: 'y' } }).seq,
    ]
    expect(seqs).toEqual([1, 2, 1, 3])
  })
})

describe('AC-21 restart', () => {
  it('AC-21 continues after the saved seq, asking for it once per session', () => {
    const asked: string[] = []
    saved.set(a, 7)
    const bs = createEventBus({
      savedSeq: (sid) => (asked.push(sid), saved.get(sid) ?? 0),
      push,
      summaries: async () => summaries,
    })
    expect(bs.session({ sessionId: a, type: 'status', status: 'idle' }).seq).toBe(8)
    expect(bs.session({ sessionId: a, type: 'status', status: 'working' }).seq).toBe(9)
    expect(asked).toEqual([a])
  })
  it('AC-21 the bus writes no files (the ChatLog saves)', async () => {
    bus().session({ sessionId: a, type: 'block', block: blocks.userText('1', 'x') })
    await expect(readFile(join(data, 'sessions', a, 'chat.ndjson'), 'utf8')).rejects.toThrow()
  })
})

describe('AC-23 currentSeq', () => {
  it('AC-23 counts live-only events too and seeds from the saved seq', () => {
    saved.set(a, 4)
    const bs = bus()
    expect(bs.currentSeq(a)).toBe(4)
    bs.session({ sessionId: a, type: 'patch', id: 'x', patch: { text: 'y' }, transient: true })
    bs.session({ sessionId: a, type: 'status', status: 'working' })
    expect(bs.currentSeq(a)).toBe(6)
    expect(bs.currentSeq(b)).toBe(0)
  })
})

describe('AC-22 pushes', () => {
  it('AC-22 pushes every session event on session:event with its seq', () => {
    const e = bus().session({ sessionId: a, type: 'status', status: 'working' })
    expect(pushed).toEqual([{ event: 'session:event', payload: e }])
  })
  it('AC-22 lastQueue remembers the queue of the last queue event', () => {
    const bs = bus()
    const item = { id: 'm1', text: 'next', at: 1, mode: 'queue' as const }
    expect(bs.lastQueue(a)).toEqual([])
    bs.session({
      sessionId: a,
      type: 'queue',
      change: { op: 'queued', item, at: 1, queue: [item] },
    })
    expect(bs.lastQueue(a)).toEqual([item])
    expect(bs.lastQueue(b)).toEqual([])
  })
  it('AC-22 jobChanged pushes jobs:changed with the summary (no payload)', () => {
    const j = job({ sessionId: a, payload: { secret: 1 } })
    bus().jobChanged(j)
    expect(pushed.map((p) => p.event)).toEqual(['jobs:changed'])
    const sent = (pushed[0]?.payload as { job: Record<string, unknown> }).job
    expect(sent).toMatchObject({ id: j.id, status: j.status, label: j.label })
    expect('payload' in sent).toBe(false)
  })
  it('AC-22 sessionsChanged calls before the scheduled task run coalesce into one push', async () => {
    const tasks: (() => void)[] = []
    const bs = createEventBus({
      savedSeq: () => 0,
      push,
      summaries: async () => (listCalls++, summaries),
      schedule: (task) => void tasks.push(task),
    })
    bs.sessionsChanged()
    bs.sessionsChanged()
    bs.sessionsChanged()
    expect(tasks).toHaveLength(1)
    tasks[0]?.()
    await vi.waitFor(() => expect(pushed).toHaveLength(1))
    expect(pushed).toEqual([{ event: 'sessions:changed', payload: { sessions: summaries } }])
    expect(listCalls).toBe(1)
    bs.sessionsChanged()
    expect(tasks).toHaveLength(2)
  })

})
