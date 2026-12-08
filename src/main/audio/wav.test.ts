import { describe, expect, it } from 'vitest'
import { encodeWav, readWav, rmsDb } from './wav'

describe('wav', () => {
  it('round-trips mono 16-bit samples with the right length', () => {
    const samples = new Float32Array([0, 0.5, -0.5, 1, -1])
    const bytes = encodeWav(samples, 8000)
    expect(bytes.subarray(0, 4).toString('ascii')).toBe('RIFF')
    expect(bytes.subarray(8, 12).toString('ascii')).toBe('WAVE')
    const wav = readWav(bytes)
    expect(wav.rate).toBe(8000)
    expect(wav.channels).toBe(1)
    expect(wav.samples).toHaveLength(5)
    expect(wav.samples[1]).toBeCloseTo(0.5, 3)
    expect(wav.seconds).toBeCloseTo(5 / 8000, 6)
  })

  it('clips values outside -1 to 1', () => {
    const wav = readWav(encodeWav(new Float32Array([2, -2]), 8000))
    expect(wav.samples[0]).toBeCloseTo(1, 3)
    expect(wav.samples[1]).toBeCloseTo(-1, 3)
  })

  it('rejects data that is not a WAV file', () => {
    expect(() => readWav(Buffer.from('nope'))).toThrow(/WAV/)
  })

  it('measures loudness in dB relative to full scale', () => {
    expect(rmsDb(new Float32Array([1, -1, 1, -1]))).toBeCloseTo(0, 3)
    expect(rmsDb(new Float32Array([0.1, -0.1]))).toBeCloseTo(-20, 1)
    expect(rmsDb(new Float32Array([0, 0]))).toBe(-Infinity)
  })
})
