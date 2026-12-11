import { describe, expect, it, vi } from 'vitest'
import type { ChatOpened } from '@shared/ipc/harness/contract-chat'
import type { SessionEvent } from '@shared/session-events'
import type { ChatViewState } from './events'
import { SID, blockEvent, text } from './fixtures'
import { openSessionChat } from './open-session-chat'

/** A controllable `chat:open` and `session:event` pair that records call order. */
function rig() {
  const order: string[] = []
  const listeners = new Set<(e: SessionEvent) => void>()
  const opens: Array<(r: ChatOpened) => void> = []
  const states: ChatViewState[] = []
  const deps = {
    sessionId: SID,
    status: 'idle' as const,
    subscribe: (l: (e: SessionEvent) => void) => {
      order.push('subscribe')
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    open: () => {
      order.push('open')
      return new Promise<ChatOpened>((resolve) => void opens.push(resolve))
    },
    onState: (s: ChatViewState) => void states.push(s),
  }
  const emit = (e: SessionEvent) => listeners.forEach((l) => l(e))
  const opened = (lastSeq: number, ids: string[]): ChatOpened => ({
    blocks: ids.map((id) => text(id, 'user', id)),
    lastSeq,
    queue: [],
    isRunning: false,
  })
  return { order, opens, states, deps, emit, opened, listeners }
}
const last = (s: ChatViewState[]) => s[s.length - 1]
/** Lets every pending promise callback run (no timer, no wait). */
const settled = () => new Promise<void>((resolve) => setImmediate(resolve))

describe('AC-38 open a session chat without losing events', () => {
  it('AC-38 subscribes before chat:open and applies events buffered during it in seq order', async () => {
    const r = rig()
    const chat = openSessionChat(r.deps)
    expect(r.order).toEqual(['subscribe', 'open'])
    r.emit(blockEvent(4, text('u4', 'user', 'd')))
    r.emit(blockEvent(2, text('u2', 'user', 'b')))
    r.emit(blockEvent(3, text('u3', 'user', 'c')))
    r.opens[0]?.(r.opened(2, ['u1', 'u2']))
    await chat.ready
    expect(last(r.states)?.blocks.map((b) => b.id)).toEqual(['u1', 'u2', 'u3', 'u4'])
    expect(last(r.states)?.lastSeq).toBe(4)
    r.emit(blockEvent(5, text('u5', 'user', 'e')))
    expect(last(r.states)?.lastSeq).toBe(5)
  })
  it('AC-38 a gap calls chat:open again and keeps buffering', async () => {
    const r = rig()
    const chat = openSessionChat(r.deps)
    r.opens[0]?.(r.opened(1, ['u1']))
    await chat.ready
    r.emit(blockEvent(5, text('u5', 'user', 'e')))
    expect(r.order).toEqual(['subscribe', 'open', 'open'])
    r.opens[1]?.(r.opened(5, ['u1', 'u5']))
    await vi.waitFor(() => expect(last(r.states)?.lastSeq).toBe(5))
  })
  it('AC-38 stop unsubscribes and ignores a late chat:open', async () => {
    const r = rig()
    const chat = openSessionChat(r.deps)
    chat.stop()
    r.opens[0]?.(r.opened(1, ['u1']))
    await settled()
    expect(r.listeners.size).toBe(0)
    expect(r.states).toEqual([])
  })
})
