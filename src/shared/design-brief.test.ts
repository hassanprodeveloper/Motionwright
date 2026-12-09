import { describe, expect, it } from 'vitest'
import { BRIEF_MAX, DesignBrief, MAX_COLORS } from './design-brief'
import { sample } from './design-brief-fixture'

describe('DesignBrief', () => {
  it('accepts a complete brief', () => {
    expect(DesignBrief.parse(sample)).toEqual(sample)
  })
  it('refuses more than 12 colours and non hex colours', () => {
    const many = Object.fromEntries(
      Array.from({ length: MAX_COLORS + 1 }, (_, i) => [`c${i}`, '#000000']),
    )
    expect(DesignBrief.safeParse({ ...sample, colors: many }).success).toBe(false)
    expect(DesignBrief.safeParse({ ...sample, colors: { primary: 'red' } }).success).toBe(false)
  })
  it('refuses more than 6 type roles and a name over 80 characters', () => {
    const roles = Object.fromEntries(
      Array.from({ length: 7 }, (_, i) => [`r${i}`, { family: 'A' }]),
    )
    expect(DesignBrief.safeParse({ ...sample, typography: roles }).success).toBe(false)
    expect(DesignBrief.safeParse({ ...sample, name: 'x'.repeat(81) }).success).toBe(false)
  })
  it('keeps the size cap a documented constant', () => {
    expect(BRIEF_MAX).toBe(12_000)
  })
})
