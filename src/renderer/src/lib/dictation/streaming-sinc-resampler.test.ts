import { describe, expect, it } from 'vitest'
import { StreamingSincResampler } from './streaming-sinc-resampler'

function sine(rate: number, hz: number, seconds: number): Float32Array {
  return Float32Array.from({ length: rate * seconds }, (_, i) =>
    Math.sin((2 * Math.PI * hz * i) / rate),
  )
}

function resampleInBlocks(input: Float32Array, from: number, to: number, block: number) {
  const resampler = new StreamingSincResampler(from, to)
  const out: number[] = []
  for (let at = 0; at < input.length; at += block) {
    out.push(...resampler.process(input.subarray(at, at + block)))
  }
  return Float32Array.from(out)
}

describe('StreamingSincResampler', () => {
  it('passes samples through at the same rate', () => {
    const input = sine(16000, 440, 1)
    const output = new StreamingSincResampler(16000, 16000).process(input)
    expect(Array.from(output.subarray(0, 5))).toEqual(Array.from(input.subarray(0, 5)))
  })

  it('48 kHz to 16 kHz yields about a third of the samples', () => {
    const output = resampleInBlocks(sine(48000, 440, 1), 48000, 16000, 128)
    expect(Math.abs(output.length - 16000)).toBeLessThan(40)
  })

  it('keeps an in-band tone near full amplitude and removes one above the new Nyquist', () => {
    const peak = (a: Float32Array): number =>
      a.subarray(2000).reduce((m, v) => Math.max(m, Math.abs(v)), 0)
    expect(peak(resampleInBlocks(sine(48000, 1000, 1), 48000, 16000, 128))).toBeGreaterThan(0.9)
    expect(peak(resampleInBlocks(sine(48000, 12000, 1), 48000, 16000, 128))).toBeLessThan(0.05)
  })

  it('gives the same output however the stream is cut into blocks', () => {
    const input = sine(44100, 300, 0.5)
    const a = resampleInBlocks(input, 44100, 16000, 128)
    const b = resampleInBlocks(input, 44100, 16000, 1000)
    const n = Math.min(a.length, b.length) - 10
    for (let i = 0; i < n; i += 97) expect(a[i]).toBeCloseTo(b[i] ?? 0, 4)
  })
})
