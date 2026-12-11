import { describe, expect, it } from 'vitest'
import type { QueueChange } from '@shared/blocks-stream'
import { createTurnInbox } from './inbox'
import type { InboxItem } from './inbox'

const item = (id: string, patch: Partial<InboxItem> = {}): InboxItem => ({
  id,
  at: 1,
  mode: 'queue',
  source: 'user',
  text: id,
  ...patch,
})

describe('turn inbox', () => {
  it('AC-26 keeps waiting messages in order and reports each change with the whole queue', () => {
    const changes: QueueChange[] = []
    const inbox = createTurnInbox(
      (_s, c) => changes.push(c),
      () => 5,
    )
    inbox.push('s', item('m1'))
    inbox.push('s', item('m2'))
    expect(inbox.count('s')).toBe(2)
    expect(changes.map((c) => [c.op, c.queue.map((q) => q.id)])).toEqual([
      ['queued', ['m1']],
      ['queued', ['m1', 'm2']],
    ])
    expect(inbox.take('s').map((i) => i.id)).toEqual(['m1', 'm2'])
    expect(changes.slice(2).map((c) => c.op)).toEqual(['dequeued', 'dequeued'])
    expect(inbox.count('s')).toBe(0)
  })

  it('AC-26 never shows harness items in the queue but delivers them with the rest', () => {
    const changes: QueueChange[] = []
    const inbox = createTurnInbox(
      (_s, c) => changes.push(c),
      () => 5,
    )
    inbox.push('s', item('r1', { source: 'harness', note: 'Resumed' }))
    inbox.push('s', item('m1'))
    expect(inbox.count('s')).toBe(1)
    expect(changes.every((c) => c.item.id !== 'r1')).toBe(true)
    expect(inbox.take('s').map((i) => i.id)).toEqual(['r1', 'm1'])
  })

  it('AC-28 takes back a waiting message, and not a delivered one', () => {
    const changes: QueueChange[] = []
    const inbox = createTurnInbox(
      (_s, c) => changes.push(c),
      () => 5,
    )
    inbox.push('s', item('m1'))
    inbox.push('s', item('m2'))
    expect(inbox.cancel('s', 'm1')).toBe(true)
    expect(changes.at(-1)).toMatchObject({
      op: 'cancelled',
      item: { id: 'm1' },
      queue: [{ id: 'm2' }],
    })
    inbox.take('s')
    expect(inbox.cancel('s', 'm2')).toBe(false)
  })

  it('AC-23 clear drops everything waiting with cancelled changes', () => {
    const changes: QueueChange[] = []
    const inbox = createTurnInbox(
      (_s, c) => changes.push(c),
      () => 5,
    )
    inbox.push('s', item('m1'))
    inbox.clear('s')
    expect(inbox.take('s')).toEqual([])
    expect(changes.at(-1)).toMatchObject({ op: 'cancelled', queue: [] })
  })
})
