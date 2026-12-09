import { describe, expect, it, vi } from 'vitest'
import { submitText } from './chat-port'
import type { ChatPort } from './chat-port'
import { emptyQueue } from './chat-queue'

const port = (canQueue: boolean, send = vi.fn().mockResolvedValue(undefined)): ChatPort => ({
  canQueue,
  send,
})

describe('submitText', () => {
  it('sends straight away when idle', async () => {
    const p = port(false)
    const q = await submitText(p, 'idle', emptyQueue, ' hi ', () => 'q1')
    expect(p.send).toHaveBeenCalledWith({ kind: 'text', text: 'hi' }, 'now')
    expect(q).toBe(emptyQueue)
  })
  it('queues locally while working when the port cannot queue', async () => {
    const p = port(false)
    const q = await submitText(p, 'thinking', emptyQueue, 'later', () => 'q1')
    expect(p.send).not.toHaveBeenCalled()
    expect(q.items).toEqual([{ id: 'q1', text: 'later' }])
  })
  it('hands the message to a queueing port while working', async () => {
    const p = port(true)
    const q = await submitText(p, 'thinking', emptyQueue, 'later', () => 'q1')
    expect(p.send).toHaveBeenCalledWith({ kind: 'text', text: 'later' }, 'queue')
    expect(q.items).toEqual([])
  })
  it('falls back to the local queue when the port rejects while working', async () => {
    const p = port(true, vi.fn().mockRejectedValue(new Error('busy')))
    const q = await submitText(p, 'thinking', emptyQueue, 'later', () => 'q1')
    expect(q.items).toHaveLength(1)
  })
  it('lets an idle send failure surface', async () => {
    const p = port(false, vi.fn().mockRejectedValue(new Error('busy')))
    await expect(submitText(p, 'idle', emptyQueue, 'x', () => 'q')).rejects.toThrow('busy')
  })
})
