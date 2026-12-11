import { describe, expect, it } from 'vitest'
import { wavSeconds } from './wav'
import { wavHeader as wav } from './wav-fixture'

describe('AC-51 pack voice length comes from the WAV header', () => {
  it('data bytes / byte rate, skipping other chunks', () => {
    expect(wavSeconds(wav(48_000, 120_000), 200_000)).toBe(2.5)
    expect(wavSeconds(wav(48_000, 120_000, true), 200_000)).toBe(2.5)
  })

  it('caps a data size larger than the file', () => {
    const head = wav(48_000, 0xffffffff)
    expect(wavSeconds(head, head.length + 48_000)).toBe(1)
  })

  it('not a WAV or a zero byte rate gives undefined', () => {
    expect(wavSeconds(Buffer.from('ID3 not a wav at all'), 100)).toBeUndefined()
    expect(wavSeconds(wav(0, 100), 200)).toBeUndefined()
  })
})
