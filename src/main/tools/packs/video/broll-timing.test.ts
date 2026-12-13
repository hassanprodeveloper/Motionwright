import { describe, expect, it } from 'vitest'
import {
  MIN_GAP,
  MIN_HOLD,
  GRAPHIC_LEAD,
  graphicStart,
  keyWordStart,
  normalizePlacements,
  splitLines,
} from './broll-timing'

const w = (text: string, start: number, end = start + 0.3) => ({ text, start, end })

describe('splitLines (word times to a line by line plan)', () => {
  it('splits at sentence ends and at long pauses', () => {
    const words = [
      w('We', 0),
      w('grew.', 0.4),
      w('Revenue', 1.5),
      w('hit', 1.9),
      w('ten', 2.9),
      w('grand', 3.2),
    ]
    const lines = splitLines(words)
    expect(lines.map((l) => l.text)).toEqual(['We grew.', 'Revenue hit', 'ten grand'])
    expect(lines[1]).toMatchObject({ start: 1.5, end: expect.closeTo(2.2, 5) })
  })
  it('returns nothing for no words', () => expect(splitLines([])).toEqual([]))
})

describe('graphic start', () => {
  it('starts 0.2 s before the key word, never before 0', () => {
    expect(GRAPHIC_LEAD).toBe(0.2)
    expect(graphicStart(5)).toBeCloseTo(4.8)
    expect(graphicStart(0.1)).toBe(0)
  })
  it('finds the key word ignoring case and punctuation', () => {
    const words = [w('It', 0), w('cost', 1), w('$10,000.', 2)]
    expect(keyWordStart(words, '$10,000')).toBe(2)
    expect(keyWordStart(words, 'COST')).toBe(1)
    expect(keyWordStart(words, 'nope')).toBeUndefined()
  })
})

describe('normalizePlacements', () => {
  const p = (start: number, end: number, mode: 'cutaway' | 'overlay' = 'cutaway') => ({
    start,
    end,
    mode,
  })
  it('sorts, clamps to the video and holds at least 1.5 s', () => {
    expect(MIN_HOLD).toBe(1.5)
    const r = normalizePlacements([p(8, 8.5), p(1, 4)], 20)
    expect(r.placements.map((x) => [x.start, x.end])).toEqual([
      [1, 4],
      [8, 9.5],
    ])
  })
  it('drops a graphic that cannot hold 1.5 s before the end', () => {
    const r = normalizePlacements([p(19.5, 20)], 20)
    expect(r.placements).toEqual([])
    expect(r.warnings.join(' ')).toMatch(/19.5/)
  })
  it('never overlaps: a later start is pushed to the earlier end', () => {
    const r = normalizePlacements([p(1, 5), p(4, 9)], 20)
    expect(r.placements.map((x) => [x.start, x.end])).toEqual([
      [1, 5],
      [5, 9],
    ])
  })
  it('extends a pushed graphic to the minimum hold', () => {
    const r = normalizePlacements([p(1, 5), p(4, 6)], 20)
    expect(r.placements.map((x) => [x.start, x.end])).toEqual([
      [1, 5],
      [5, 6.5],
    ])
  })
  it('closes a gap under 0.4 s so the speaker does not flicker', () => {
    expect(MIN_GAP).toBe(0.4)
    const r = normalizePlacements([p(1, 4), p(4.3, 8)], 20)
    expect(r.placements.map((x) => [x.start, x.end])).toEqual([
      [1, 4.3],
      [4.3, 8],
    ])
  })
  it('warns when the speaker is never shown at the start or the end', () => {
    const r = normalizePlacements([p(0, 4), p(10, 20)], 20)
    expect(r.warnings.some((x) => /open/.test(x))).toBe(true)
    expect(r.warnings.some((x) => /close/.test(x))).toBe(true)
  })
  it('warns for a cutaway over 8 s', () => {
    const r = normalizePlacements([p(2, 12)], 20)
    expect(r.warnings.some((x) => /8 s/.test(x))).toBe(true)
  })
})
