// Adapted from Orca src/renderer/src/components/settings/voice/VoiceDictationLanguageSetting.tsx (MIT, © 2026 Lovecast Inc.).
import type { ReactNode } from 'react'
import { DICTATION_LANGUAGE_AUTO } from '@shared/dictation/language'
import type { SpeechModelManifest } from '@shared/dictation/types'
import {
  describeLanguageSetting,
  languageIgnored,
  languageOptions,
} from '../../../lib/voice-settings/language-options'
import { SettingsRow } from '../SettingsRow'
import { ChoiceSelector } from './ChoiceSelector'
import type { VoiceSectionProps } from './voice-types'

/** The language you speak; disabled, with the reason, when the selected model ignores it. */
export function LanguageRow({
  voice,
  onChange,
  model,
}: VoiceSectionProps & { model: SpeechModelManifest | undefined }): ReactNode {
  const locale = typeof navigator === 'undefined' ? undefined : navigator.language
  const language = voice.dictationLanguage || DICTATION_LANGUAGE_AUTO
  return (
    <SettingsRow
      title="Language"
      description={describeLanguageSetting(model, language, locale)}
      control={
        <ChoiceSelector
          label="Language"
          value={language}
          choices={languageOptions(language, model, locale)}
          hasSearch
          isDisabled={languageIgnored(model)}
          onChange={(dictationLanguage) => onChange({ dictationLanguage })}
        />
      }
    />
  )
}
