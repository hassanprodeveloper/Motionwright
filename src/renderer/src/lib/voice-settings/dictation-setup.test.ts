import { describe, expect, it } from 'vitest'
import type { SpeechModelManifest } from '@shared/dictation/types'
import { dictationSetupModel } from './dictation-setup'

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
const catalog = [model('big'), model('fast', { recommended: true })]
const base = { catalog, selectedModelId: 'none', ratingLanguage: 'en' }

describe('dictationSetupModel', () => {
  it('suggests a model when none is selected', () => {
    expect(dictationSetupModel({ ...base, selectedState: undefined })?.id).toBe('fast')
  })
  it('offers nothing once the selected model is ready or downloading', () => {
    for (const status of ['ready', 'downloading', 'extracting'] as const) {
      expect(
        dictationSetupModel({ ...base, selectedState: { id: 'none', status } }),
      ).toBeUndefined()
    }
  })
})
