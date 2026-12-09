import type { Cue, Word } from '@shared/audio'

const MAX_SECONDS = 3.5
const MIN_SECONDS = 0.8
const SENTENCE_END = /[.!?…]["')\]]?$/
const SOFT_END = /[,;:–—]$/

type Options = { portrait: boolean }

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
 * Builds caption cues from word times: at most two lines per cue (32 characters, 24 on portrait canvases),
 * at most 3.5 s, at least 0.8 s. Cues end after sentence punctuation first, then commas once a line is full.
 */
export function buildCues(words: readonly Word[], { portrait }: Options): Cue[] {
  const max = portrait ? 24 : 32
  const groups: Word[][] = []
  let current: Word[] = []
  const close = (): void => {
    if (current.length > 0) groups.push(current)
    current = []
  }
  for (const word of words) {
    const first = current[0]
    const tooLong = first !== undefined && word.end - first.start > MAX_SECONDS
    const tooBig =
      current.length > 0 && wrap([...current.map((w) => w.text), word.text], max).length > 2
    if (tooLong || tooBig) close()
    current.push(word)
    const text = word.text
    const first2 = current[0]
    const held = first2 ? word.end - first2.start : 0
    if (SENTENCE_END.test(text) && held >= MIN_SECONDS) close()
    else if (SOFT_END.test(text) && current.map((w) => w.text).join(' ').length >= max) close()
  }
  close()
  const cues = groups.map((g) => toCue(g, max))
  // Stretch short cues forward into the silence after them, never over the next cue.
  return cues.map((c, i) => {
    const wanted = c.start + MIN_SECONDS
    if (c.end >= wanted) return c
    const limit = cues[i + 1]?.start ?? Infinity
    return { ...c, end: Math.min(wanted, limit) }
  })
}

/** The two files the composition reads: JSON data and a script that sets `window.CAPTIONS` (no fetch needed). */
export function captionFiles(cues: readonly Cue[]): { json: string; js: string } {
  const json = JSON.stringify(cues, null, 2)
  return { json, js: `window.CAPTIONS = ${JSON.stringify(cues)};\n` }
}
