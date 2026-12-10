import { readFile, writeFile } from 'node:fs/promises'
import type { Sentence, Word } from './schemas'

/** Spec 054: joins chunk WAVs (mono 16-bit PCM, as the speech sidecar writes them) and shifts their times. */

export type Wav = { rate: number; pcm: Buffer }

/** Reads mono 16-bit PCM from a RIFF file; anything else is refused with a plain message. */
export function parseWav(buf: Buffer): Wav {
  if (buf.length < 12 || buf.toString('ascii', 0, 4) !== 'RIFF')
    throw new Error('A part of the voiceover is not a WAV file.')
  let rate = 0
  let at = 12
  while (at + 8 <= buf.length) {
    const id = buf.toString('ascii', at, at + 4)
    const size = buf.readUInt32LE(at + 4)
    const body = at + 8
    if (id === 'fmt ') {
      const channels = buf.readUInt16LE(body + 2)
      rate = buf.readUInt32LE(body + 4)
      if (buf.readUInt16LE(body) !== 1 || channels !== 1 || buf.readUInt16LE(body + 14) !== 16)
        throw new Error('A part of the voiceover is not mono 16-bit audio.')
    } else if (id === 'data') {
      return { rate, pcm: buf.subarray(body, Math.min(buf.length, body + size)) }
    }
    at = body + size + (size % 2)
  }
  throw new Error('A part of the voiceover has no audio.')
}

/** Mono 16-bit PCM file around `pcm`. */
export function wavFile(pcm: Buffer, rate: number): Buffer {
  const head = Buffer.alloc(44)
  head.write('RIFF', 0, 'ascii')
  head.writeUInt32LE(36 + pcm.length, 4)
  head.write('WAVEfmt ', 8, 'ascii')
  head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20)
  head.writeUInt16LE(1, 22)
  head.writeUInt32LE(rate, 24)
  head.writeUInt32LE(rate * 2, 28)
  head.writeUInt16LE(2, 32)
  head.writeUInt16LE(16, 34)
  head.write('data', 36, 'ascii')
  head.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([head, pcm])
}

/**
 * Writes the parts one after another into `outFile`, `gaps[i]` seconds of silence after part i (the last
 * gap is ignored). Returns where each part starts, measured from the written samples, and the total length.
 */
export async function joinWavs(
  files: readonly string[],
  gaps: readonly number[],
  outFile: string,
): Promise<{ starts: number[]; seconds: number }> {
  const wavs = await Promise.all(files.map(async (f) => parseWav(await readFile(f))))
  const rate = wavs[0]?.rate ?? 0
  if (wavs.some((w) => w.rate !== rate))
    throw new Error('The parts of the voiceover differ in sample rate.')
  const parts: Buffer[] = []
  const starts: number[] = []
  let samples = 0
  wavs.forEach((w, i) => {
    starts.push(samples / rate)
    parts.push(w.pcm)
    samples += w.pcm.length / 2
    if (i < wavs.length - 1) {
      const gap = Math.floor((gaps[i] ?? 0) * rate + 1e-6) // the sidecar's int(rate * pause)
      parts.push(Buffer.alloc(gap * 2))
      samples += gap
    }
  })
  await writeFile(outFile, wavFile(Buffer.concat(parts), rate))
  return { starts, seconds: samples / rate }
}

export const shiftSentences = (list: readonly Sentence[], by: number): Sentence[] =>
  list.map((s) => ({ ...s, start: s.start + by, end: s.end + by }))

export const shiftWords = (list: readonly Word[], by: number): Word[] =>
  list.map((w) => ({ ...w, start: w.start + by, end: w.end + by }))
