import { readFile, writeFile } from 'node:fs/promises'
import type { PauseCue, ScriptLine } from '@shared/audio'
import { POST_RATE } from './post'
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

/** Joins cleaned lines with their gaps into one mono WAV; reports where each piece sits, gaps excluded. */
export async function assemble(
  pieces: Piece[],
  outFile: string,
): Promise<{ seconds: number; spans: Span[] }> {
  const parts: Float32Array[] = []
  const spans: Span[] = []
  let at = 0
  for (const piece of pieces) {
    const wav = readWav(await readFile(piece.file))
    if (wav.rate !== POST_RATE || wav.channels !== 1)
      throw new Error('A cleaned line has an unexpected sample rate.')
    parts.push(wav.samples, new Float32Array(Math.round(piece.gapAfter * POST_RATE)))
    spans.push({
      line: piece.line,
      start: at / POST_RATE,
      end: (at + wav.samples.length) / POST_RATE,
    })
    at += wav.samples.length + Math.round(piece.gapAfter * POST_RATE)
  }
  const all = new Float32Array(at)
  let offset = 0
  for (const part of parts) {
    all.set(part, offset)
    offset += part.length
  }
  await writeFile(outFile, encodeWav(all, POST_RATE))
  return { seconds: at / POST_RATE, spans }
}
