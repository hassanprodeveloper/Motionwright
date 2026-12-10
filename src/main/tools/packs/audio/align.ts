import type { Sentence, Word } from './schemas'

/** Carried over from `main:src/main/audio/{align,sentences}.ts` (specs 008, 021). */

const words = (text: string): string[] => text.split(/\s+/).filter((w) => w.length > 0)

/** Splits a script into sentences the same way the speech sidecar does. */
export const splitSentences = (text: string): string[] =>
  text
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)

/**
 * Word times derived from sentence times, for when no transcriber is installed: each sentence's words
 * share its time evenly.
 */
export function wordsFromSentences(sentences: readonly Sentence[]): Word[] {
  return sentences.flatMap((s) => {
    const parts = words(s.text)
    const slot = (s.end - s.start) / Math.max(1, parts.length)
    return parts.map((text, i) => ({
      text,
      start: s.start + i * slot,
      end: s.start + (i + 1) * slot,
    }))
  })
}

/** Sentences of `script` spread over `seconds` by their length (a recording without a transcriber). */
export function spreadSentences(script: string, seconds: number): Sentence[] {
  const parts = splitSentences(script)
  const total = parts.reduce((n, p) => n + p.length, 0) || 1
  let at = 0
  return parts.map((text) => {
    const start = at
    at += (text.length / total) * seconds
    return { text, start, end: at }
  })
}

const SENTENCE_END = /[.!?]["')\]]?$/

/** Groups transcribed words into sentences by their punctuation, for pacing scenes. */
export function sentencesFromWords(heard: readonly Word[]): Sentence[] {
  const out: Sentence[] = []
  let group: Word[] = []
  const flush = (): void => {
    const first = group[0]
    const last = group.at(-1)
    if (first && last)
      out.push({ text: group.map((w) => w.text).join(' '), start: first.start, end: last.end })
    group = []
  }
  for (const w of heard) {
    group.push(w)
    if (SENTENCE_END.test(w.text)) flush()
  }
  flush()
  return out
}

/**
 * The speech engine knows when each sentence starts and ends; a transcriber's first word after a pause is
 * often late. When the word counts match, the first and last word of each sentence move to those edges.
 */
export function anchorToSentences(heard: readonly Word[], sentences: readonly Sentence[]): Word[] {
  const counts = sentences.map((s) => words(s.text).length)
  if (counts.reduce((a, b) => a + b, 0) !== heard.length) return [...heard]
  const out = heard.map((w) => ({ ...w }))
  let at = 0
  sentences.forEach((s, i) => {
    const first = out[at]
    const last = out[at + (counts[i] ?? 0) - 1]
    if (first) first.start = s.start
    if (last) last.end = Math.max(s.end, last.start)
    if (first && first.end < first.start) first.end = first.start
    at += counts[i] ?? 0
  })
  return out
}

/** The script's spelling for the heard words, only when the counts match; times stay from the audio. */
export function alignScript(heard: readonly Word[], script: string): Word[] {
  const written = words(script)
  if (written.length !== heard.length) return [...heard]
  return heard.map((w, i) => ({ ...w, text: written[i] ?? w.text }))
}
