/** Minimal WAV helpers: write mono 16-bit PCM, read PCM back for checks. No dependency. */

export function encodeWav(samples: Float32Array, rate: number): Buffer {
  const data = samples.length * 2
  const out = Buffer.alloc(44 + data)
  out.write('RIFF', 0, 'ascii')
  out.writeUInt32LE(36 + data, 4)
  out.write('WAVEfmt ', 8, 'ascii')
  out.writeUInt32LE(16, 16)
  out.writeUInt16LE(1, 20) // PCM
  out.writeUInt16LE(1, 22) // mono
  out.writeUInt32LE(rate, 24)
  out.writeUInt32LE(rate * 2, 28)
  out.writeUInt16LE(2, 32)
  out.writeUInt16LE(16, 34)
  out.write('data', 36, 'ascii')
  out.writeUInt32LE(data, 40)
  for (let i = 0; i < samples.length; i += 1) {
    const v = Math.max(-1, Math.min(1, samples[i] ?? 0))
    out.writeInt16LE(Math.round(v * 32767), 44 + i * 2)
  }
  return out
}

export type Wav = { rate: number; channels: number; samples: Float32Array; seconds: number }

/** Reads 16-bit PCM WAV data (interleaved when stereo). Throws a plain error for anything else. */
export function readWav(bytes: Buffer): Wav {
  if (
    bytes.length < 44 ||
    bytes.toString('ascii', 0, 4) !== 'RIFF' ||
    bytes.toString('ascii', 8, 12) !== 'WAVE'
  )
    throw new Error('Not a WAV file')
  let rate = 0
  let channels = 0
  let offset = 12
  while (offset + 8 <= bytes.length) {
    const id = bytes.toString('ascii', offset, offset + 4)
    const size = bytes.readUInt32LE(offset + 4)
    const body = offset + 8
    if (id === 'fmt ') {
      channels = bytes.readUInt16LE(body + 2)
      rate = bytes.readUInt32LE(body + 4)
      if (bytes.readUInt16LE(body + 14) !== 16) throw new Error('Not a 16-bit WAV file')
    } else if (id === 'data') {
      const count = Math.floor(Math.min(size, bytes.length - body) / 2)
      const samples = new Float32Array(count)
      for (let i = 0; i < count; i += 1) samples[i] = bytes.readInt16LE(body + i * 2) / 32767
      return { rate, channels, samples, seconds: count / channels / rate }
    }
    offset = body + size + (size % 2)
  }
  throw new Error('WAV file has no data')
}

/** Root-mean-square level in dB relative to full scale. Silence is -Infinity. */
export function rmsDb(samples: Float32Array): number {
  let sum = 0
  for (const s of samples) sum += s * s
  const rms = Math.sqrt(sum / Math.max(1, samples.length))
  return rms === 0 ? -Infinity : 20 * Math.log10(rms)
}
