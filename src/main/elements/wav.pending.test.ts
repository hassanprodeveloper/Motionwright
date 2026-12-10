import { describe, expect, it } from 'vitest'
import { wavSeconds } from './wav'

/** A PCM WAV header: `fmt ` (byte rate) then optional `LIST`, then `data` of `dataBytes`. */
function wav(byteRate: number, dataBytes: number, withList = false): Buffer {
  const fmt = Buffer.alloc(24)
  fmt.write('fmt ', 0, 'latin1')
  fmt.writeUInt32LE(16, 4)
  fmt.writeUInt16LE(1, 8)
  fmt.writeUInt16LE(1, 10)
  fmt.writeUInt32LE(byteRate / 2, 12)
  fmt.writeUInt32LE(byteRate, 16)
  fmt.writeUInt16LE(2, 20)
  fmt.writeUInt16LE(16, 22)
  const list = Buffer.from('LIST\u0004\u0000\u0000\u0000abcd', 'latin1')
  const data = Buffer.alloc(8)
  data.write('data', 0, 'latin1')
  data.writeUInt32LE(dataBytes, 4)
  const riff = Buffer.alloc(12)
  riff.write('RIFF', 0, 'latin1')
  riff.writeUInt32LE(Math.min(0xffffffff, 4 + fmt.length + data.length + dataBytes), 4)
  riff.write('WAVE', 8, 'latin1')
  return Buffer.concat([riff, fmt, ...(withList ? [list] : []), data])
}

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
