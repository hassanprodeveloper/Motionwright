import type { ScriptLine } from './schemas'

/** Spec 054: a long script is spoken in parts, each of whole sentences and about 40 s of speech at most (a longer sentence is a chunk of its own). */

/** Characters spoken per second at speed 1 (conversational English, with pauses). */
export const CHARS_PER_SECOND = 15
export const CHUNK_SECONDS = 40

/** One whole line of a chunk (`line` = its index in the plan). */
export type Piece = ScriptLine & { line: number }
export type Chunk = { index: number; pieces: Piece[] }

export const estimateSeconds = (text: string, speed: number): number =>
  text.length / (CHARS_PER_SECOND * speed)

/**
 * Groups lines (already planned) into chunks of whole lines. A chunk never ends inside a sentence: a line
 * longer than a chunk becomes a chunk of its own (the voice splits it into pieces itself). No chunk is empty and the
 * order of the text never changes.
 */
export function splitIntoChunks(
  lines: readonly ScriptLine[],
  speed: number,
  maxSeconds = CHUNK_SECONDS,
): Chunk[] {
  const chunks: Chunk[] = []
  let used = 0
  lines.forEach((l, line) => {
    const piece: Piece = { ...l, line }
    const own = estimateSeconds(l.text, speed)
    const open = chunks.at(-1)
    if (open && used + own <= maxSeconds) {
      open.pieces.push(piece)
      used += own
    } else {
      chunks.push({ index: chunks.length, pieces: [piece] })
      used = own
    }
  })
  return chunks
}

/** Seconds of speech estimated for a chunk. */
export const chunkSeconds = (c: Chunk, speed: number): number =>
  c.pieces.reduce((n, p) => n + estimateSeconds(p.text, speed), 0)

/** Time limit of one sidecar call for a chunk: scaled to its length, 60 s at least, 300 s at most. */
export const chunkTimeoutMs = (c: Chunk, speed: number): number =>
  Math.min(300_000, Math.max(60_000, Math.round(chunkSeconds(c, speed) * 6_000)))
