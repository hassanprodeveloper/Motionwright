import { readFile, writeFile } from 'node:fs/promises'
import type { Sentence } from '../schemas'
import { POST_RATE } from './post'
import { stitch } from './unit-stitch'
import { encodeWav, readWav } from './wav-read'

export type Piece = { file: string; line: number; gapAfter: number }
export type Span = { line: number; start: number; end: number }

/**
 * Joins cleaned pieces with their planned gaps into one mono WAV (10 ms fades so a join cannot click, levels moved
 * toward the median by at most 3 dB, exactly the planned gaps); reports where each piece sits.
 */
export async function assemble(
  pieces: Piece[],
  outFile: string,
): Promise<{ seconds: number; spans: Span[] }> {
  const units = await Promise.all(
    pieces.map(async (piece) => {
      const wav = readWav(await readFile(piece.file))
      if (wav.rate !== POST_RATE || wav.channels !== 1)
        throw new Error('A cleaned line has an unexpected sample rate.')
      return { samples: wav.samples, rate: wav.rate, pauseAfter: piece.gapAfter, line: piece.line }
    }),
  )
  const joined = stitch(units)
  await writeFile(outFile, encodeWav(joined.samples, joined.rate))
  return {
    seconds: joined.seconds,
    spans: joined.spans.map((span, i) => ({ line: pieces[i]?.line ?? 0, ...span })),
  }
}

/** One sentence per script line, from the start of its first piece to the end of its last. */
export const sentencesOf = (lines: { text: string }[], spans: Span[]): Sentence[] =>
  lines.map((line, i) => {
    const mine = spans.filter((s) => s.line === i)
    return { text: line.text, start: mine[0]?.start ?? 0, end: mine.at(-1)?.end ?? 0 }
  })

export type NarrationProgress = {
  phase: 'speaking' | 'checking' | 'assembling'
  /** The piece being worked on, from 1, and how many pieces there are. */
  unit: number
  units: number
  /** While speaking: the take just finished, and the takes per piece. */
  take?: number
  takes?: number
  done: number
  total: number
  /** While speaking: the length of the take just finished, and whether it came from disk. */
  seconds?: number
  reused?: boolean
}
