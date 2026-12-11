// Adapted from Orca src/renderer/src/components/settings/voice/voice-microphone-test-wav.ts (MIT, © 2026 Lovecast Inc.).
import { describe, expect, it } from 'vitest'
import { encodeMonoWav } from './microphone-wav'

describe('encodeMonoWav', () => {
  it('writes a 16-bit mono PCM header and clamped samples', async () => {
    const blob = encodeMonoWav(new Float32Array([0, 1, -1, 2]), 16000)
    expect(blob.type).toBe('audio/wav')
    expect(blob.size).toBe(44 + 8)
    const view = new DataView(await blob.arrayBuffer())
    const ascii = (at: number) =>
      String.fromCharCode(...[0, 1, 2, 3].map((i) => view.getUint8(at + i)))
    expect([ascii(0), ascii(8), ascii(36)]).toEqual(['RIFF', 'WAVE', 'data'])
    expect(view.getUint32(24, true)).toBe(16000)
    expect(view.getUint16(22, true)).toBe(1)
    expect([44, 46, 48, 50].map((at) => view.getInt16(at, true))).toEqual([0, 32767, -32768, 32767])
  })
})
