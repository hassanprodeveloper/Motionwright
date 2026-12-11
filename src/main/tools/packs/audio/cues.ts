import type { Cue, Word } from './schemas'

export const CUE_MAX_SECONDS = 3.5
export const CUE_MIN_SECONDS = 0.8
export const LINE_CHARS = { landscape: 32, portrait: 24 } as const

const SENTENCE_END = /[.!?…]["')\]]?$/
const SOFT_END = /[,;:–—]$/

/** Greedy wrap into lines no longer than `max` characters; a longer single word keeps its own line. */
function wrap(words: readonly string[], max: number): string[] {
  const lines: string[] = []
  for (const w of words) {
    const last = lines.at(-1)
    if (last !== undefined && last.length + 1 + w.length <= max)
      lines[lines.length - 1] = `${last} ${w}`
    else lines.push(w)
  }
  return lines
}

const toCue = (group: readonly Word[], max: number): Cue => ({
  start: group[0]?.start ?? 0,
  end: group.at(-1)?.end ?? 0,
  lines: wrap(
    group.map((w) => w.text),
    max,
  ),
})

/**
 * Caption cues from word times (carried over from spec 008): at most two lines of 32 characters (24 on
 * portrait canvases), at most 3.5 s and at least 0.8 s without overlapping the next cue; cues end after
 * sentence punctuation first, then after a comma once a line is full. Times come from the audio.
 */
export function buildCues(words: readonly Word[], opts: { portrait: boolean }): Cue[] {
  const max = opts.portrait ? LINE_CHARS.portrait : LINE_CHARS.landscape
  const groups: Word[][] = []
  let current: Word[] = []
  const close = (): void => {
    if (current.length > 0) groups.push(current)
    current = []
  }
  for (const word of words) {
    const first = current[0]
    const tooLong = first !== undefined && word.end - first.start > CUE_MAX_SECONDS
    const tooBig =
      current.length > 0 && wrap([...current.map((w) => w.text), word.text], max).length > 2
    if (tooLong || tooBig) close()
    current.push(word)
    const start = current[0]?.start ?? word.start
    if (SENTENCE_END.test(word.text) && word.end - start >= CUE_MIN_SECONDS) close()
    else if (SOFT_END.test(word.text) && current.map((w) => w.text).join(' ').length >= max) close()
  }
  close()
  const cues = groups.map((g) => toCue(g, max))
  // Stretch short cues forward into the silence after them, never over the next cue.
  return cues.map((c, i) => {
    const wanted = c.start + CUE_MIN_SECONDS
    if (c.end >= wanted) return c
    const limit = cues[i + 1]?.start ?? Infinity
    return { ...c, end: Math.min(wanted, limit) }
  })
}
