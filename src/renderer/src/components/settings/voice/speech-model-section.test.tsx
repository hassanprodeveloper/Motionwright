import { defaultDictationSettings, type DictationSettings } from '@shared/dictation/settings'
import type { SpeechModelManifest } from '@shared/dictation/types'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SpeechModelSection } from './SpeechModelSection'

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

describe('SpeechModelSection', () => {
  const models = {
    catalog: [],
    states: [],
    deleting: new Set<string>(),
    refresh: async () => {},
    download: noop,
    cancel: noop,
    remove: noop,
  }
  const catalog = [
    model({ id: 'old', label: 'Old', replacedBy: 'm1' }),
    model(),
    model({ id: 'o', label: 'GPT Transcribe', provider: 'openai', sizeBytes: undefined }),
  ]
  it('lists on-device models with their columns and the language row, never retired ones', () => {
    const out = html(
      <SpeechModelSection
        voice={voice()}
        onChange={noop}
        catalog={catalog}
        states={[]}
        models={models}
        ratingLanguage="en"
        selectedModel={undefined}
      />,
    )
    for (const t of [
      'Speech model',
      'On this computer',
      'Cloud',
      'Quality',
      'Size',
      'Parakeet',
      'Language',
    ])
      expect(out).toContain(t)
    expect(out).not.toContain('>Old<')
    expect(out).not.toContain('GPT Transcribe')
  })
  it('opens on the Cloud tab when a cloud model is selected', () => {
    const out = html(
      <SpeechModelSection
        voice={voice({ sttModel: 'o' })}
        onChange={noop}
        catalog={catalog}
        states={[]}
        models={models}
        ratingLanguage="en"
        selectedModel={catalog[2]}
      />,
    )
    expect(out).toContain('GPT Transcribe')
    expect(out).toContain('Add API key')
    expect(out).not.toContain('>Parakeet<')
  })
})
