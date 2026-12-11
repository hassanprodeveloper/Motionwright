import { encodeWav } from '../live/wav'

export { encodeWav }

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
