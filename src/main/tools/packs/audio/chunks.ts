import type { ScriptLine } from './schemas'

/** Spec 054: a long script is spoken in parts, each of whole sentences and about 40 s of speech at most. */

/** Characters spoken per second at speed 1 (conversational English, with pauses). */
export const CHARS_PER_SECOND = 15
export const CHUNK_SECONDS = 40

/** One spoken piece: a whole line, or part of a line too long for one chunk (`line` = its line index). */
export type Piece = ScriptLine & { line: number }
export type Chunk = { index: number; pieces: Piece[] }

export const estimateSeconds = (text: string, speed: number): number =>
  text.length / (CHARS_PER_SECOND * speed)

/** Cuts `text` into parts of at most `max` characters, at a comma when there is one, else at a space. */
export function splitLong(text: string, max: number): string[] {
  const out: string[] = []
  let rest = text.trim()
  while (rest.length > max) {
    const window = rest.slice(0, max + 1)
    const comma = window.lastIndexOf(', ')
    const space = window.lastIndexOf(' ')
    const at = comma >= max / 3 ? comma + 1 : space >= max / 3 ? space : max
    out.push(rest.slice(0, at).trim())
    rest = rest.slice(at).trim()
  }
  if (rest) out.push(rest)
  return out
}

/** Groups lines (already planned) into chunks. No chunk is empty; the order of the text never changes. */
export function splitIntoChunks(
  lines: readonly ScriptLine[],
  speed: number,
  maxSeconds = CHUNK_SECONDS,
): Chunk[] {
  const maxChars = Math.max(20, Math.floor(maxSeconds * CHARS_PER_SECOND * speed))
  const pieces: Piece[] = lines.flatMap((l, line) => {
    const parts = splitLong(l.text, maxChars)
    return parts.map((text, i): Piece => {
      const last = i === parts.length - 1
      return { ...l, text, line, ...(last ? {} : { pause: 'none' as const }) }
    })
  })
  const chunks: Chunk[] = []
  let used = 0
  for (const piece of pieces) {
    const own = estimateSeconds(piece.text, speed)
    const open = chunks.at(-1)
    if (open && used + own <= maxSeconds) {
      open.pieces.push(piece)
      used += own
    } else {
      chunks.push({ index: chunks.length, pieces: [piece] })
      used = own
    }
  }
  return chunks
}

/** Seconds of speech estimated for a chunk. */
export const chunkSeconds = (c: Chunk, speed: number): number =>
  c.pieces.reduce((n, p) => n + estimateSeconds(p.text, speed), 0)

/** Time limit of one sidecar call for a chunk: scaled to its length, 60 s at least, 300 s at most. */
export const chunkTimeoutMs = (c: Chunk, speed: number): number =>
  Math.min(300_000, Math.max(60_000, Math.round(chunkSeconds(c, speed) * 6_000)))
