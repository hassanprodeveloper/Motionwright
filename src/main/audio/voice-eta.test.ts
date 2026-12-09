import { describe, expect, it } from 'vitest'
import { describeDuration, estimate, voiceNote } from './voice-eta'

const m = (audioSeconds: number, wallSeconds: number, words = 10) => ({
  audioSeconds,
  wallSeconds,
  words,
})

describe('estimate', () => {
  it('says nothing before two chunks were measured', () => {
    expect(estimate([m(3, 3)], 40)).toEqual({ slow: false })
  })
  it('derives real-time factor and time left from what was measured', () => {
    const r = estimate([m(4, 8), m(4, 8)], 20) // 2x real time, 0.4 s of speech per word
    expect(r.rtf).toBeCloseTo(2)
    expect(r.etaSeconds).toBeCloseTo(16) // 20 words * 0.4 s * 2
    expect(r.slow).toBe(true)
  })
  it('is not slow when synthesis keeps ahead of playback', () => {
    expect(estimate([m(4, 1), m(4, 1)], 10).slow).toBe(false)
  })
  it('uses only the latest chunks, so a slow warm-up fades out', () => {
    const early = Array.from({ length: 4 }, () => m(4, 20))
    const late = Array.from({ length: 6 }, () => m(4, 2))
    expect(estimate([...early, ...late], 10).rtf).toBeCloseTo(0.5)
  })
})

describe('text', () => {
  it('writes durations people read', () => {
    expect(describeDuration(9)).toBe('9 s')
    expect(describeDuration(72)).toBe('1 min 12 s')
    expect(describeDuration(600)).toBe('10 min')
  })
  it('explains slowness honestly and only when measured', () => {
    expect(voiceNote(false)).toBeUndefined()
    expect(voiceNote(true)).toMatch(/computer is slower/)
    expect(voiceNote(true)).toMatch(/background/)
  })
})
