import { seconds1 } from './audio-output'
import type { Sentence } from './schemas'

/** Room for the times inside a job summary (`RESULT_SUMMARY_MAX` is 2000; the rest holds the heading and notes). */
export const TIMES_BUDGET = 1600
const CLIP = 40

const clip = (text: string): string =>
  text.length <= CLIP ? text : `${text.slice(0, CLIP - 1).trimEnd()}…`

const line = (group: Sentence[]): string => {
  const [first] = group
  const last = group[group.length - 1]
  if (!first || !last) return ''
  const more = group.length > 1 ? ` (+${group.length - 1} more)` : ''
  return `${seconds1(first.start)}-${seconds1(last.end)} s: ${clip(first.text)}${more}`
}

/**
 * Sentence times as text that always fits `budget` characters: one line per sentence when they fit, else
 * neighbouring sentences are merged into groups (the first words of each group, its start and end) until they do.
 * The full per-sentence times stay in `timings.json`.
 */
export function timesSummary(sentences: Sentence[], budget = TIMES_BUDGET): string {
  if (sentences.length === 0) return ''
  for (let size = 1; size <= sentences.length; size++) {
    const lines: string[] = []
    for (let i = 0; i < sentences.length; i += size) lines.push(line(sentences.slice(i, i + size)))
    const text = lines.join('\n')
    if (text.length <= budget) {
      return size === 1
        ? text
        : `${text}\n(${sentences.length} sentences grouped by ${size}; every sentence time is in timings.json)`
    }
  }
  return `${sentences.length} sentences, ${line(sentences)}`.slice(0, budget)
}
