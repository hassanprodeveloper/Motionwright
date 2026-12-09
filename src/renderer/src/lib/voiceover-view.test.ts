import { describe, expect, it } from 'vitest'
import { itemLabel, progressOf, toState } from './voiceover-view'
import type { ItemState } from './voiceover-view'

describe('voiceover view', () => {
  it('turns an outcome into an item state', () => {
    expect(toState({ state: 'done', versionId: 'v3', final: false })).toEqual({
      kind: 'done',
      versionId: 'v3',
      final: false,
    })
    expect(toState({ state: 'skipped', reason: 'No voiceover.' })).toEqual({
      kind: 'skipped',
      reason: 'No voiceover.',
    })
    expect(toState({ state: 'failed', error: 'x' })).toEqual({ kind: 'failed', error: 'x' })
  })

  it('labels each state in plain words', () => {
    expect(itemLabel({ kind: 'idle' })).toBe('Ready')
    expect(itemLabel({ kind: 'running' })).toBe('Re-voicing')
    expect(itemLabel({ kind: 'done', versionId: 'v2', final: true })).toBe(
      'New version v2 (draft and final)',
    )
    expect(itemLabel({ kind: 'done', versionId: 'v2', final: false })).toBe('New draft v2')
    expect(itemLabel({ kind: 'skipped', reason: 'No voiceover.' })).toBe('Skipped: No voiceover.')
    expect(itemLabel({ kind: 'failed', error: 'Boom' })).toBe('Failed: Boom')
  })

  it('counts progress over the videos that will be re-voiced', () => {
    const states: Record<string, ItemState> = {
      a: { kind: 'done', versionId: 'v2', final: false },
      b: { kind: 'failed', error: 'x' },
      c: { kind: 'running' },
      d: { kind: 'idle' },
    }
    expect(progressOf(['a', 'b', 'c', 'd'], states)).toEqual({
      total: 4,
      finished: 2,
      failed: 1,
      percent: 50,
    })
    expect(progressOf([], {})).toEqual({ total: 0, finished: 0, failed: 0, percent: 0 })
  })
})
