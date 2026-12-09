import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { runningItems } from './running-view'

const progress = (
  id: string,
  state: 'running' | 'queued' | 'done',
  fraction?: number,
): MessageBlock => ({ type: 'progress', id, stage: 'draft', state, fraction })

describe('runningItems', () => {
  it('is empty when nothing runs', () => {
    expect(runningItems([progress('p', 'done')], 'idle')).toEqual([])
  })
  it('lists Claude with what it is doing', () => {
    const items = runningItems(
      [{ type: 'thinking', id: 'k', text: '', streaming: true }],
      'thinking',
    )
    expect(items).toEqual([{ id: 'turn', label: 'Claude', detail: 'Thinking…' }])
  })
  it('lists running and queued renders with progress, skipping finished ones', () => {
    const items = runningItems(
      [progress('a', 'running', 0.4), progress('b', 'queued'), progress('c', 'done')],
      'idle',
    )
    expect(items.map((i) => [i.id, i.detail, i.percent])).toEqual([
      ['a', 'Rendering', 40],
      ['b', 'Queued', undefined],
    ])
  })
})

describe('runningItems: voiceover (spec 047)', () => {
  const voice = (state: 'queued' | 'running' | 'done', done = 0): MessageBlock => ({
    type: 'voiceover',
    id: 'v',
    state,
    done,
    total: 22,
  })
  it('lists a running voiceover with lines done and percent, and a queued one as waiting', () => {
    expect(runningItems([voice('running', 7)], 'idle')).toEqual([
      { id: 'v', label: 'Voiceover', detail: '7 of 22 lines', percent: 32 },
    ])
    expect(runningItems([voice('queued')], 'idle')).toEqual([
      { id: 'v', label: 'Voiceover', detail: 'Waiting' },
    ])
    expect(runningItems([voice('done', 22)], 'idle')).toEqual([])
  })
})
