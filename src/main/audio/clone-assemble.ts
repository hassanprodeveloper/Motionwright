import { readFile, writeFile } from 'node:fs/promises'
import type { PauseCue, ScriptLine } from '@shared/audio'
import { POST_RATE } from './post'
import { stitch } from './stitch'
import { encodeWav, readWav } from './wav'

/** Deliberate silence after a line (handoff lesson E: never a metronome). */
const GAP_SECONDS: Record<PauseCue, number> = { none: 0, short: 0.2, beat: 0.4, long: 0.8 }
/** Between the pieces of one long line. */
export const CLAUSE_GAP = 0.15

const words = (t: string): number => t.split(/\s+/).filter(Boolean).length

/** The cue a line gets when the script gave none: questions and long lines land with a beat. */
export function gapAfterLine(line: ScriptLine): number {
  const cue = line.pause ?? (line.text.endsWith('?') || words(line.text) >= 12 ? 'beat' : 'short')
  return GAP_SECONDS[cue]
}

export type Piece = { file: string; line: number; gapAfter: number }
export type Span = { line: number; start: number; end: number }

/**
 * Joins cleaned lines with their gaps into one mono WAV (spec 047 stitching: 10 ms fades so a join cannot click,
 * levels moved toward the median by at most 3 dB, exactly the planned gaps); reports where each piece sits.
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
