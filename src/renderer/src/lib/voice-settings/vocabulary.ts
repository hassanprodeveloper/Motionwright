// Adapted from Orca src/renderer/src/components/settings/voice/VoiceVocabularySetting.tsx (MIT, © 2026 Lovecast Inc.).
import { MAX_DICTATION_TERMS, MAX_DICTATION_TERM_LENGTH } from '@shared/dictation/dictionary'
import type { DictationTerm } from '@shared/dictation/types'

export type VocabularyChip = { term: string; aliases: string[] }

/** One chip per spelling: the stored list keeps one entry per "heard as". */
export function chipsBySpelling(terms: readonly DictationTerm[]): VocabularyChip[] {
  const chips = new Map<string, VocabularyChip>()
  for (const { term, heardAs } of terms) {
    const chip = chips.get(term) ?? { term, aliases: [] }
    if (heardAs) chip.aliases.push(heardAs)
    chips.set(term, chip)
  }
  return [...chips.values()]
}

/** The list with a new entry, or the same list when the field is empty, the list full, or it exists. */
export function addVocabularyTerm(
  terms: readonly DictationTerm[],
  term: string,
  heardAs: string,
): readonly DictationTerm[] {
  const spelling = term.trim().slice(0, MAX_DICTATION_TERM_LENGTH)
  const alias = heardAs.trim().slice(0, MAX_DICTATION_TERM_LENGTH)
  if (!spelling || terms.length >= MAX_DICTATION_TERMS) return terms
  // A term already keys its own spelling, so a bare one needs no second entry.
  const exists = terms.some((t) => t.term === spelling && (!alias || t.heardAs === alias))
  return exists ? terms : [...terms, { term: spelling, ...(alias ? { heardAs: alias } : {}) }]
}

export function removeVocabularyTerm(
  terms: readonly DictationTerm[],
  term: string,
): DictationTerm[] {
  return terms.filter((entry) => entry.term !== term)
}
