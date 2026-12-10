import { describe, expect, it } from 'vitest'
import { TRANSCRIPT_MAX } from './transcript'

describe('transcript', () => {
  it('AC-22 keeps a generous budget of 64 000 characters', () => {
    expect(TRANSCRIPT_MAX).toBe(64_000)
  })
})
