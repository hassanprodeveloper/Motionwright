import { describe, expect, it } from 'vitest'
import { encodeWav, sampleCount } from './wav'

const text = (b: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...b.subarray(from, to))

describe('encodeWav', () => {
  const bytes = encodeWav([new Float32Array([0, 0.5]), new Float32Array([-0.5, 1])], 48000)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

  it('writes a mono 16-bit PCM header with the right sizes and rate', () => {
    expect(text(bytes, 0, 4)).toBe('RIFF')
    expect(text(bytes, 8, 12)).toBe('WAVE')
    expect(text(bytes, 12, 16)).toBe('fmt ')
    expect(view.getUint32(16, true)).toBe(16)
    expect(view.getUint16(20, true)).toBe(1) // PCM
    expect(view.getUint16(22, true)).toBe(1) // mono
    expect(view.getUint32(24, true)).toBe(48000)
    expect(view.getUint32(28, true)).toBe(96000) // byte rate
    expect(view.getUint16(32, true)).toBe(2) // block align
    expect(view.getUint16(34, true)).toBe(16)
    expect(text(bytes, 36, 40)).toBe('data')
    expect(view.getUint32(40, true)).toBe(8)
    expect(view.getUint32(4, true)).toBe(bytes.byteLength - 8)
    expect(bytes.byteLength).toBe(44 + 8)
  })

  it('joins the chunks in order as signed 16-bit samples', () => {
    const s = [44, 46, 48, 50].map((o) => view.getInt16(o, true))
    expect(s).toEqual([0, 16384, -16384, 32767])
  })

  it('clamps out-of-range samples', () => {
    const b = encodeWav([new Float32Array([2, -2])], 8000)
    const v = new DataView(b.buffer, b.byteOffset)
    expect([v.getInt16(44, true), v.getInt16(46, true)]).toEqual([32767, -32768])
  })

  it('makes a valid empty file', () => {
    expect(encodeWav([], 44100).byteLength).toBe(44)
  })
})

describe('sampleCount', () => {
  it('adds up the chunks', () => {
    expect(sampleCount([new Float32Array(3), new Float32Array(4)])).toBe(7)
  })
})
