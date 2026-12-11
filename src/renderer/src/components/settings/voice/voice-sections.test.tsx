import { defaultDictationSettings, type DictationSettings } from '@shared/dictation/settings'
import type { SpeechModelManifest } from '@shared/dictation/types'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { instructionsToSave } from './CleanupInstructionsRow'
import { BUILT_IN_DICTATION_CLEANUP_INSTRUCTIONS } from '@shared/dictation/cleanup'
import { AdvancedSection } from './AdvancedSection'
import { CleanupSection } from './CleanupSection'
import { DictationSection } from './DictationSection'
import { MicrophoneSection } from './MicrophoneSection'
import { WordsSection } from './WordsSection'

const noop = (): void => {}
const voice = (extra: Partial<DictationSettings> = {}): DictationSettings => ({
  ...defaultDictationSettings,
  ...extra,
})
const model = (extra: Partial<SpeechModelManifest> = {}): SpeechModelManifest => ({
  id: 'm1',
  label: 'Parakeet',
  description: 'Fast.',
  type: 'transducer',
  provider: 'local',
  language: 'en',
  languages: ['en'],
  sampleRate: 16000,
  sizeBytes: 640_000_000,
  streaming: false,
  ...extra,
})
const html = (node: React.ReactNode): string => renderToStaticMarkup(node)

describe('Voice panel sections', () => {
  it('Dictation shows the switch, the static shortcut and the three modes', () => {
    const out = html(
      <DictationSection
        voice={voice()}
        onChange={noop}
        catalogLoaded
        model={undefined}
        state={undefined}
        setupModel={undefined}
        onSetup={noop}
      />,
    )
    for (const t of [
      'Dictation',
      'Shortcut',
      'Mode',
      'Auto',
      'Hold',
      'Toggle',
      'Download a speech model',
    ])
      expect(out).toContain(t)
    expect(out).not.toContain('Change')
  })

  it('Microphone shows Input, Test and Stop after silence', () => {
    const out = html(<MicrophoneSection voice={voice()} onChange={noop} readyModel={undefined} />)
    for (const t of ['Microphone', 'Input', 'Test', 'Stop after silence', 'System default'])
      expect(out).toContain(t)
  })

  it('Words shows the filler switch and the vocabulary editor', () => {
    const out = html(
      <WordsSection
        voice={voice({ dictationTerms: [{ term: 'Zod', heardAs: 'zod' }] })}
        onChange={noop}
      />,
    )
    for (const t of [
      'Remove filler words',
      'Vocabulary',
      'Word or phrase',
      'Heard as (optional)',
      'Zod ← zod',
      'Remove Zod',
    ])
      expect(out).toContain(t)
  })

  it('Cleanup is off by default and hides its extra rows', () => {
    const out = html(<CleanupSection voice={voice()} onChange={noop} />)
    expect(out).toContain('AI cleanup')
    expect(out).not.toContain('Correction word')
  })

  it('Cleanup shows agent, correction word, instructions and the Try box once on', () => {
    const out = html(
      <CleanupSection
        voice={voice({ aiCleanup: true, aiCleanupConsentAgent: 'claude' })}
        onChange={noop}
      />,
    )
    for (const t of [
      'Agent and model',
      'Haiku · Claude',
      'Correction word',
      'scratch that',
      'Instructions',
      'Built-in',
      'Try cleanup',
    ])
      expect(out).toContain(t)
  })

  it('Advanced shows GPU and keep-loaded, which a cloud model disables', () => {
    const local = html(<AdvancedSection voice={voice()} onChange={noop} model={model()} />)
    expect(local).toContain('Use GPU')
    expect(local).toContain('15 minutes')
    const cloud = html(
      <AdvancedSection voice={voice()} onChange={noop} model={model({ provider: 'openai' })} />,
    )
    expect(cloud).toContain('nothing stays loaded here')
  })
})

describe('cleanup instructions', () => {
  it('stores nothing for empty or built-in text', () => {
    expect(instructionsToSave('  ')).toBeUndefined()
    expect(instructionsToSave(BUILT_IN_DICTATION_CLEANUP_INSTRUCTIONS)).toBeUndefined()
    expect(instructionsToSave(' Keep it short. ')).toBe('Keep it short.')
  })
})
