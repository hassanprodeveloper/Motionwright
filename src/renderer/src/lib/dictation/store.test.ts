import { describe, expect, it, vi } from 'vitest'
import {
  applyModelStateEvent,
  getDictationSnapshot,
  setDictationState,
  setModelStates,
} from './store'

vi.mock('../ipc', () => ({ invoke: vi.fn(), onEvent: vi.fn() }))

describe('dictation store', () => {
  it('keeps the same array when the model states did not change', () => {
    setModelStates([{ id: 'a', status: 'ready' }])
    const before = getDictationSnapshot().modelStates
    setModelStates([{ id: 'a', status: 'ready' }])
    expect(getDictationSnapshot().modelStates).toBe(before)
  })

  it('merges one model state event over the list', () => {
    setModelStates([
      { id: 'a', status: 'downloading', progress: 0.1 },
      { id: 'b', status: 'ready' },
    ])
    applyModelStateEvent({ id: 'a', status: 'downloading', progress: 0.5 })
    const states = getDictationSnapshot().modelStates
    expect(states.find((s) => s.id === 'a')?.progress).toBe(0.5)
    expect(states).toHaveLength(2)
  })

  it('tracks the session phase', () => {
    setDictationState('listening')
    expect(getDictationSnapshot().dictationState).toBe('listening')
    setDictationState('idle')
  })
})
