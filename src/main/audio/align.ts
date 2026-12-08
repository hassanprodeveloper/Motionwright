import type { Word } from '@shared/audio'

/**
 * Uses the script's spelling for the words that were heard, but only when the counts match (then every word
 * lines up one to one). Otherwise the transcript text stays. Times always come from the audio.
 */
export function alignScript(heard: readonly Word[], script: string): Word[] {
  const written = script.split(/\s+/).filter((w) => w.length > 0)
  if (written.length !== heard.length) return [...heard]
  return heard.map((w, i) => ({ ...w, text: written[i] ?? w.text }))
}
