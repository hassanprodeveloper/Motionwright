import { describe, expect, it } from 'vitest'
import type { Sentence } from './schemas'
import { TIMES_BUDGET, timesSummary } from './times-summary'

const make = (n: number): Sentence[] =>
  Array.from({ length: n }, (_, i) => ({
    text: `Sentence number ${i} says something fairly long about the business and its margin.`,
    start: i * 3,
    end: i * 3 + 2.5,
  }))

describe('timesSummary', () => {
  it('lists every sentence when they fit', () => {
    const out = timesSummary(make(3))
    expect(out.split('\n')).toHaveLength(3)
    expect(out).toContain('0-2.5 s: Sentence number 0')
  })
  it('stays within the budget for a 5 minute and a 30 minute script', () => {
    for (const n of [100, 600]) {
      const out = timesSummary(make(n))
      expect(out.length).toBeLessThanOrEqual(TIMES_BUDGET + 120)
      expect(out).toContain('timings.json')
      expect(out).toContain('0-')
      expect(out).toContain(`${n * 3 - 0.5} s`)
    }
  })
  it('is empty without sentences', () => {
    expect(timesSummary([])).toBe('')
  })
})
