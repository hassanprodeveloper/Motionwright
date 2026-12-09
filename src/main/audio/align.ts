import type { Sentence, Word } from '@shared/audio'

/**
 * Uses the script's spelling for the words that were heard, but only when the counts match (then every word
 * lines up one to one). Otherwise the transcript text stays. Times always come from the audio.
 */
export function alignScript(heard: readonly Word[], script: string): Word[] {
  const written = script.split(/\s+/).filter((w) => w.length > 0)
  if (written.length !== heard.length) return [...heard]
  return heard.map((w, i) => ({ ...w, text: written[i] ?? w.text }))
}

/**
 * Word times derived from a narration's own sentence times, for when no transcriber is installed:
 * each sentence's words share its time evenly. Used for generated narration only.
 */
export function wordsFromSentences(
  sentences: readonly { text: string; start: number; end: number }[],
): Word[] {
  return sentences.flatMap((s) => {
    const parts = s.text.split(/\s+/).filter((w) => w.length > 0)
    const slot = (s.end - s.start) / Math.max(1, parts.length)
    return parts.map((text, i) => ({
      text,
      start: s.start + i * slot,
      end: s.start + (i + 1) * slot,
    }))
  })
}

const SENTENCE_END = /[.!?]["')\]]?$/

/** Groups transcribed words into sentences by their punctuation, for pacing scenes. */
export function sentencesFromWords(words: readonly Word[]): Sentence[] {
  const out: Sentence[] = []
  let group: Word[] = []
  const flush = (): void => {
    const first = group[0]
    const last = group.at(-1)
    if (first && last)
      out.push({ text: group.map((w) => w.text).join(' '), start: first.start, end: last.end })
    group = []
  }
  for (const w of words) {
    group.push(w)
    if (SENTENCE_END.test(w.text)) flush()
  }
  flush()
  return out
}

/**
 * The speech engine knows exactly when each sentence starts and ends; a transcriber's first word after a pause is
 * often a few tenths late. When the word counts match, the first and last word of every sentence are moved to
 * those known edges. Otherwise the words are returned as they are.
 */
export function anchorToSentences(
  heard: readonly Word[],
  sentences: readonly { text: string; start: number; end: number }[],
): Word[] {
  const counts = sentences.map((s) => s.text.split(/\s+/).filter((w) => w.length > 0).length)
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
