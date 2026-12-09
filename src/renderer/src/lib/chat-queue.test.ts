import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/blocks-stream'
import {
  emptyQueue,
  enqueue,
  isPaused,
  modeFor,
  nextToSend,
  removeQueued,
  sendNow,
} from './chat-queue'

const a = { id: 'a', text: 'first' }
const b = { id: 'b', text: 'second' }
const error: ChatBlock = { type: 'error', id: 'e', message: 'x', canRetry: true }
const agent: ChatBlock = { type: 'text', id: 't', role: 'agent', text: 'hi' }
const ready = { status: 'idle' as const, isOpened: true, blocks: [agent] }

describe('chat queue', () => {
  it('sends straight away when idle and queues while Claude works', () => {
    expect(modeFor('idle')).toBe('now')
    expect(modeFor('thinking')).toBe('queue')
  })
  it('keeps messages in order and removes one on cancel', () => {
    const q = enqueue(enqueue(emptyQueue, a), b)
    expect(q.items.map((i) => i.id)).toEqual(['a', 'b'])
    expect(removeQueued(q, 'a').items).toEqual([b])
  })
  it('waits while Claude works, then delivers the head', () => {
    const q = enqueue(emptyQueue, a)
    expect(nextToSend(q, { ...ready, status: 'thinking' })).toBeUndefined()
    expect(nextToSend(q, ready)).toEqual(a)
    expect(nextToSend(emptyQueue, ready)).toBeUndefined()
  })
  it('pauses after a failed turn', () => {
    const q = enqueue(emptyQueue, a)
    expect(isPaused([agent, error])).toBe(true)
    expect(nextToSend(q, { ...ready, blocks: [error] })).toBeUndefined()
  })
  it('send now moves the message first and ignores a pause', () => {
    const q = sendNow(enqueue(enqueue(emptyQueue, a), b), 'b')
    expect(q.items.map((i) => i.id)).toEqual(['b', 'a'])
    expect(nextToSend(q, { ...ready, blocks: [error] })).toEqual(b)
    expect(removeQueued(q, 'b').interruptId).toBeUndefined()
    expect(sendNow(q, 'zzz')).toBe(q)
  })
})
