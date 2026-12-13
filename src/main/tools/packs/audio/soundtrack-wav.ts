/** A 16-bit PCM stereo WAV (44-byte header) from two float channels in -1..1. */
export function stereoWav(left: Float32Array, right: Float32Array, rate: number): Buffer {
  const n = Math.min(left.length, right.length)
  const data = n * 4
  const buf = Buffer.alloc(44 + data)
  buf.write('RIFF', 0, 'ascii')
  buf.writeUInt32LE(36 + data, 4)
  buf.write('WAVEfmt ', 8, 'ascii')
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(2, 22)
  buf.writeUInt32LE(rate, 24)
  buf.writeUInt32LE(rate * 4, 28)
  buf.writeUInt16LE(4, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36, 'ascii')
  buf.writeUInt32LE(data, 40)
  const pcm = (v: number): number => Math.round(Math.max(-1, Math.min(1, v)) * 32767)
  for (let i = 0; i < n; i += 1) {
    buf.writeInt16LE(pcm(left[i] ?? 0), 44 + i * 4)
    buf.writeInt16LE(pcm(right[i] ?? 0), 46 + i * 4)
  }
  return buf
}
