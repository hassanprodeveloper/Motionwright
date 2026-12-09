import { describe, expect, it } from 'vitest'
import type { ScriptLine } from '@shared/audio'
import type { SpeakProgress } from './voice-eta'
import { speakProgress } from './voice-progress'

const LINES: ScriptLine[] = [{ text: 'One two three.' }, { text: 'Four five.' }]

describe('speakProgress', () => {
  it('counts lines done once all their takes are made and measures each new take', () => {
    const seen: SpeakProgress[] = []
    let clock = 0
    const report = speakProgress(
      LINES,
      (p) => seen.push(p),
      () => (clock += 2000),
    )
    const at = (unit: number, take: number, extra = {}) =>
      report({
        phase: 'speaking',
        lineId: 'x',
        unit,
        units: 2,
        take,
        takes: 2,
        done: 0,
        total: 4,
        seconds: 1.5,
        ...extra,
      })
    at(1, 1)
    at(1, 2)
    at(2, 1, { reused: true })
    at(2, 2)
    expect(seen.map((p) => p.linesDone)).toEqual([0, 1, 1, 2])
    expect(seen.map((p) => p.linesTotal)).toEqual([2, 2, 2, 2])
    expect(seen[0]?.measure).toEqual({ audioSeconds: 1.5, wallSeconds: 2, words: 3 })
    expect(seen[2]?.measure).toBeUndefined() // came from disk: not a speed measurement
    expect(seen[0]?.remainingWords).toBe(3 + 2 * 2) // one take of line 1 and both of line 2
    expect(seen[3]?.remainingWords).toBe(0)
  })

  it('ignores the checking and assembling phases', () => {
    const seen: SpeakProgress[] = []
    speakProgress(LINES, (p) => seen.push(p))({
      phase: 'checking',
      lineId: 'x',
      unit: 1,
      units: 2,
      done: 0,
      total: 4,
    })
    expect(seen).toEqual([])
  })
})
