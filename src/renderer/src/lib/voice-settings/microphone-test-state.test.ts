import { describe, expect, it } from 'vitest'
import { clock, concatFrames, meterLevel } from './microphone-test-state'

describe('microphone test helpers', () => {
  it('joins frames in order', () => {
    const joined = concatFrames([new Float32Array([1, 2]), new Float32Array([3])])
    expect([...joined]).toEqual([1, 2, 3])
    expect(concatFrames([]).length).toBe(0)
  })
  it('scales and clamps the level', () => {
    expect(meterLevel(0)).toBe(0)
    expect(meterLevel(0.05)).toBeCloseTo(0.4)
    expect(meterLevel(1)).toBe(1)
  })
  it('formats a clock', () => {
    expect(clock(0)).toBe('0:00')
    expect(clock(9.9)).toBe('0:09')
    expect(clock(75)).toBe('1:15')
  })
})
