// Adapted from Orca src/renderer/src/components/settings/voice/voice-speech-model-rows.ts (MIT, © 2026 Lovecast Inc.).
import type { SpeechModelState } from '@shared/ipc/harness/contract-dictation'
import type { SpeechModelManifest } from '@shared/dictation/types'
import { describe, expect, it } from 'vitest'
import {
  isSpeechModelDownloading,
  speechModelQualityText,
  speechModelRows,
  withModelState,
} from './speech-model-rows'

const model = (id: string, extra: Partial<SpeechModelManifest> = {}): SpeechModelManifest => ({
  id,
  label: id,
  description: '',
  type: 'transducer',
  provider: 'local',
  language: 'en',
  languages: ['en'],
  sampleRate: 16000,
  streaming: false,
  ...extra,
})
const state = (id: string, status: SpeechModelState['status']): SpeechModelState => ({ id, status })

describe('speechModelRows', () => {
  const catalog = [
    model('fr-only', { languages: ['fr'] }),
    model('en-a'),
    model('old', { replacedBy: 'en-a' }),
    model('gone', { replacedBy: 'en-a' }),
    model('cloud', { provider: 'openai' }),
  ]
  const states = [state('old', 'ready')]
  it('puts supported first, unsupported next, retired downloads last', () => {
    const ids = speechModelRows(catalog, states, 'local', 'en').map((r) => r.manifest.id)
    expect(ids).toEqual(['en-a', 'fr-only', 'old'])
  })
  it('never lists a retired model without files, and splits by tab', () => {
    const local = speechModelRows(catalog, [], 'local', 'en').map((r) => r.manifest.id)
    expect(local).not.toContain('gone')
    expect(speechModelRows(catalog, [], 'cloud', 'en').map((r) => r.manifest.id)).toEqual(['cloud'])
  })
})

describe('helpers', () => {
  it('knows downloading states', () => {
    expect(isSpeechModelDownloading(state('a', 'downloading'))).toBe(true)
    expect(isSpeechModelDownloading(state('a', 'extracting'))).toBe(true)
    expect(isSpeechModelDownloading(state('a', 'ready'))).toBe(false)
    expect(isSpeechModelDownloading(undefined)).toBe(false)
  })
  it('words the quality cell', () => {
    expect(speechModelQualityText({ kind: 'unmeasured' })).toBe('Not measured')
    expect(speechModelQualityText({ kind: 'unsupported' })).toBe('Doesn’t support your language')
    const errorRate = {
      language: 'en',
      percent: 2,
      metric: 'wer',
      test: 'librispeech',
      clips: 1,
      measuredOn: '2026-01-01',
    } as const
    expect(speechModelQualityText({ kind: 'rated', tier: 5, errorRate })).toBe('Excellent')
    expect(speechModelQualityText({ kind: 'rated', tier: 1, errorRate })).toBe('Poor')
  })
  it('replaces or appends a model state', () => {
    const list = [state('a', 'not-downloaded')]
    expect(withModelState(list, state('a', 'ready'))).toEqual([state('a', 'ready')])
    expect(withModelState(list, state('b', 'ready'))).toHaveLength(2)
  })
})
