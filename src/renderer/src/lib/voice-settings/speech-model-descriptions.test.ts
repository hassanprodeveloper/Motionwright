import type { SpeechModelManifest } from '@shared/dictation/types'
import { describe, expect, it } from 'vitest'
import { speechModelDescription } from './speech-model-descriptions'

const base: SpeechModelManifest = {
  id: 'x',
  label: 'X',
  description: '',
  type: 'transducer',
  provider: 'local',
  language: 'en',
  languages: ['en', 'de'],
  sampleRate: 16000,
  streaming: false,
}

describe('speechModelDescription', () => {
  it('prefers the catalog line', () => {
    expect(speechModelDescription({ ...base, description: 'Mine.' })).toBe('Mine.')
  })
  it('says where cloud audio goes', () => {
    expect(speechModelDescription({ ...base, provider: 'openai' })).toBe(
      'Sends your audio to OpenAI.',
    )
    expect(speechModelDescription({ ...base, provider: 'openai-compatible' })).toContain('service')
  })
  it('describes known local models and counts languages', () => {
    expect(speechModelDescription({ ...base, id: 'parakeet-tdt-0.6b-v3-int8' })).toBe(
      'Fast. 2 European languages.',
    )
    expect(speechModelDescription(base)).toBeUndefined()
  })
})
