import { describe, expect, it } from 'vitest'
import { fitSpeed } from './refresh-fit'

describe('fitSpeed', () => {
  it('keeps the pace when the new narration is about as long as the old one', () => {
    expect(fitSpeed(9.6, 10)).toBe(1)
    expect(fitSpeed(10, 10)).toBe(1)
  })
  it('speeds up when the new narration is longer so the scenes still fit', () => {
    expect(fitSpeed(12, 10)).toBeCloseTo(1.2, 2)
  })
  it('slows down when it is much shorter, but not below the floor', () => {
    expect(fitSpeed(9.1, 10)).toBeCloseTo(0.91, 2)
    expect(fitSpeed(8.5, 10)).toBe(0.9)
  })
  it('never goes above the ceiling', () => {
    expect(fitSpeed(30, 10)).toBe(1.25)
  })
})
