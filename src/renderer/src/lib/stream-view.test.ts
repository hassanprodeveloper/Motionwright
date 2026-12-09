import { describe, expect, it } from 'vitest'
import { thinkingSummary } from './stream-view'

describe('thinkingSummary', () => {
  it('is the last non-empty line, shortened', () => {
    expect(thinkingSummary('first\n\nsecond line\n  ')).toBe('second line')
    expect(thinkingSummary('x'.repeat(200))).toHaveLength(80)
    expect(thinkingSummary('')).toBe('')
  })
})
