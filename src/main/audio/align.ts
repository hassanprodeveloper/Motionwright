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
