// Adapted from Orca src/renderer/src/components/settings/voice/VoiceDictationLanguageSetting.tsx (MIT, © 2026 Lovecast Inc.).
import type { SpeechModelManifest } from '@shared/dictation/types'
import { describe, expect, it } from 'vitest'
import { describeLanguageSetting, languageIgnored, languageOptions } from './language-options'

const model = (extra: Partial<SpeechModelManifest>): SpeechModelManifest => ({
  id: 'm',
  label: 'Model M',
  description: '',
  type: 'whisper',
  provider: 'local',
  language: 'multilingual',
  languages: ['en', 'de'],
  sampleRate: 16000,
  streaming: false,
  ...extra,
})

describe('language picker', () => {
  it('starts with Auto-detect and includes a saved code once', () => {
    const options = languageOptions('xx', undefined, 'en')
    expect(options[0]).toEqual({ value: 'auto', label: 'Auto-detect' })
    expect(options.filter((o) => o.value === 'xx')).toHaveLength(1)
    expect(options.some((o) => o.value === 'de')).toBe(true)
  })
  it('explains a model that ignores the language', () => {
    const one = model({ languages: ['en'] })
    expect(languageIgnored(one)).toBe(true)
    expect(describeLanguageSetting(one, 'auto', 'en')).toBe(
      'The language you speak. Model M always uses English.',
    )
    expect(describeLanguageSetting(model({}), 'auto', 'en')).toBe(
      'The language you speak. Model M detects it by itself.',
    )
  })
  it('warns when the model lacks the chosen language', () => {
    const m = model({ dictationLanguages: ['en'] })
    expect(languageIgnored(m)).toBe(false)
    expect(describeLanguageSetting(m, 'de', 'en')).toContain("doesn't support German")
    expect(describeLanguageSetting(m, 'en', 'en')).toBe(
      'The language you speak. Quality is rated for it.',
    )
  })
})
