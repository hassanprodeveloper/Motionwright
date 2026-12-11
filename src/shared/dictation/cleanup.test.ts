import { describe, expect, it } from 'vitest'
import {
  BUILT_IN_DICTATION_CLEANUP_INSTRUCTIONS,
  activeDictationCorrectionWord,
  buildDictationCleanupPrompt,
  isDictationCleanupOn,
  sanitizeDictationCleanupOutput,
} from './cleanup'

describe('spec 057 AI cleanup (Orca dictation-cleanup)', () => {
  it('is on only with the switch on and consent given to Claude', () => {
    expect(isDictationCleanupOn({ aiCleanup: true, aiCleanupConsentAgent: 'claude' })).toBe(true)
    expect(isDictationCleanupOn({ aiCleanup: true })).toBe(false)
    expect(isDictationCleanupOn({ aiCleanup: false, aiCleanupConsentAgent: 'claude' })).toBe(false)
  })

  it('keeps the correction word only while cleanup is on', () => {
    expect(
      activeDictationCorrectionWord({ aiCleanup: true, aiCleanupConsentAgent: 'claude' }),
    ).toBe('scratch that')
    expect(activeDictationCorrectionWord({ aiCleanup: false })).toBe('')
  })

  it('builds the prompt with instructions, cue, terms and the text as data', () => {
    const prompt = buildDictationCleanupPrompt({
      text: 'at four scratch that at five',
      voice: { dictationCorrectionWord: 'scratch that' },
      terms: [{ term: 'Motionwright' }, { term: 'Motionwright' }, { term: ' ' }],
    })
    expect(prompt).toContain(BUILT_IN_DICTATION_CLEANUP_INSTRUCTIONS)
    expect(prompt).toContain('"scratch that"')
    expect(prompt).toContain('exactly like this: Motionwright.')
    expect(prompt.endsWith('<dictation>\nat four scratch that at five\n</dictation>')).toBe(true)
  })

  it('uses custom instructions and leaves the cue out when cleared', () => {
    const prompt = buildDictationCleanupPrompt({
      text: 'hi',
      voice: { aiCleanupInstructions: 'Only fix commas.', dictationCorrectionWord: '' },
      terms: [],
    })
    expect(prompt).toContain('Only fix commas.')
    expect(prompt).not.toContain('take back')
  })

  it('unwraps a reply that echoed the dictation tags and rejects an empty one', () => {
    expect(sanitizeDictationCleanupOutput('<dictation>\nAt five.\n</dictation>')).toBe('At five.')
    expect(sanitizeDictationCleanupOutput('  \r\n ')).toBeNull()
  })
})
