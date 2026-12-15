import type { BrollMode } from './broll-inputs'

/** Timing rules for b-roll over a talking head (spec 061 S6; ideas from iart talking-head-b-roll, MIT). Pure code. */

export const MIN_HOLD = 1.5
export const MIN_GAP = 0.4
export const GRAPHIC_LEAD = 0.2
export const MAX_COVER = 8
/** A pause this long inside a sentence ends a line. */
const LINE_PAUSE = 0.6

export type TimedWord = { text: string; start: number; end: number }
export type Line = { text: string; start: number; end: number; words: TimedWord[] }
export type Placement = {
  start: number
  end: number
  mode: BrollMode
  position?: string | undefined
}

/** Words to lines: a line ends at . ! ? or after a pause of 0.6 s. */
export function splitLines(words: readonly TimedWord[]): Line[] {
  const lines: Line[] = []
  let cur: TimedWord[] = []
  const flush = () => {
    const first = cur[0]
    const last = cur.at(-1)
    if (first && last)
      lines.push({
        text: cur.map((x) => x.text).join(' '),
        start: first.start,
        end: last.end,
        words: cur,
      })
    cur = []
  }
  words.forEach((word, i) => {
    cur.push(word)
    const next = words[i + 1]
    if (/[.!?]["')]?$/.test(word.text) || (next && next.start - word.end >= LINE_PAUSE)) flush()
  })
  flush()
  return lines
}

/** A graphic appears 0.2 s before the word it shows, so the eye is ready when the word is heard. */
export const graphicStart = (wordStart: number): number => Math.max(0, wordStart - GRAPHIC_LEAD)

const clean = (s: string): string =>
  s.toLowerCase().replace(/^[^\p{L}\p{N}$%]+|[^\p{L}\p{N}$%]+$/gu, '')

/** Start time of the first word equal to `key` (case and edge punctuation ignored). */
export const keyWordStart = (words: readonly TimedWord[], key: string): number | undefined =>
  words.find((x) => clean(x.text) === clean(key))?.start

const r2 = (n: number): number => Math.round(n * 100) / 100

/**
 * Makes placements playable: sorted, inside the video, each held at least 1.5 s, none overlapping, gaps under
 * 0.4 s closed. A graphic that cannot hold 1.5 s is dropped with a warning. Warns on rhythm problems.
 */
export function normalizePlacements(
  raw: readonly Placement[],
  total: number,
): { placements: Placement[]; warnings: string[] } {
  const warnings: string[] = []
  const out: Placement[] = []
  for (const p of [...raw].sort((a, b) => a.start - b.start)) {
    const prev = out.at(-1)
    const start = Math.max(0, p.start, prev ? prev.end : 0)
    let end = Math.min(total, Math.max(p.end, start + MIN_HOLD))
    if (end - start < MIN_HOLD - 1e-6 || end <= start) {
      warnings.push(
        `Dropped the graphic at ${String(p.start)} s: it cannot be held ${String(MIN_HOLD)} s without overlap or past the end.`,
      )
      continue
    }
    end = r2(end)
    if (prev && start - prev.end < MIN_GAP) prev.end = r2(start)
    out.push({ ...p, start: r2(start), end })
  }
  const first = out[0]
  const last = out.at(-1)
  if (first && first.start < 1)
    warnings.push('The film should open on the speaker: the first graphic starts under 1 s.')
  if (last && total - last.end < 1)
    warnings.push(
      'The film should close on the speaker: the last graphic ends within 1 s of the end.',
    )
  for (const p of out)
    if (p.mode === 'cutaway' && p.end - p.start > MAX_COVER)
      warnings.push(
        `The cutaway at ${String(p.start)} s lasts over ${String(MAX_COVER)} s; break it up with the speaker.`,
      )
  return { placements: out, warnings }
}
