// Adapted from Orca src/renderer/src/components/settings/voice/VoiceVocabularySetting.tsx (MIT, © 2026 Lovecast Inc.).
import { MAX_DICTATION_TERMS } from '@shared/dictation/dictionary'
import { describe, expect, it } from 'vitest'
import { addVocabularyTerm, chipsBySpelling, removeVocabularyTerm } from './vocabulary'

describe('vocabulary', () => {
  it('groups aliases under one spelling', () => {
    const chips = chipsBySpelling([
      { term: 'Kubernetes', heardAs: 'cooper netties' },
      { term: 'Kubernetes', heardAs: 'cube er netties' },
      { term: 'Zod' },
    ])
    expect(chips).toEqual([
      { term: 'Kubernetes', aliases: ['cooper netties', 'cube er netties'] },
      { term: 'Zod', aliases: [] },
    ])
  })
  it('adds trimmed entries, with the alias only when given', () => {
    expect(addVocabularyTerm([], '  Zod ', '')).toEqual([{ term: 'Zod' }])
    expect(addVocabularyTerm([], 'Zod', ' zod ')).toEqual([{ term: 'Zod', heardAs: 'zod' }])
  })
  it('ignores empty, repeated and over-limit additions', () => {
    const list = [{ term: 'Zod' }]
    expect(addVocabularyTerm(list, '  ', '')).toBe(list)
    expect(addVocabularyTerm(list, 'Zod', '')).toBe(list)
    expect(addVocabularyTerm(list, 'Zod', 'zod')).toHaveLength(2)
    const full = Array.from({ length: MAX_DICTATION_TERMS }, (_, i) => ({ term: `t${i}` }))
    expect(addVocabularyTerm(full, 'new', '')).toBe(full)
  })
  it('removes every entry of a spelling', () => {
    expect(
      removeVocabularyTerm([{ term: 'a' }, { term: 'a', heardAs: 'x' }, { term: 'b' }], 'a'),
    ).toEqual([{ term: 'b' }])
  })
})
