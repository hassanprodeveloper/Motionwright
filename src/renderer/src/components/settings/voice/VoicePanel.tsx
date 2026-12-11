import type { ReactNode } from 'react'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { speechModelRatingLanguage } from '@shared/dictation/quality'
import { notifyDictationSettingsChanged } from '../../../lib/dictation/settings-store'
import { dictationSetupModel } from '../../../lib/voice-settings/dictation-setup'
import { useAppSettings } from '../../../lib/sessions/use-app-settings'
import { useVoiceModels } from '../../../lib/voice-settings/use-voice-models'
import { AdvancedSection } from './AdvancedSection'
import { CleanupSection } from './CleanupSection'
import { DictationSection } from './DictationSection'
import { MicrophoneSection } from './MicrophoneSection'
import { SpeechModelSection } from './SpeechModelSection'
import { WordsSection } from './WordsSection'

/** Settings > Voice (spec 060), laid out like Orca's Voice pane: each change is one partial `settings:update`. */
export function VoicePanel(): ReactNode {
  const { settings, error, update } = useAppSettings()
  const models = useVoiceModels()
  if (!settings) return <Text type="supporting">{error ?? 'Loading…'}</Text>
  const voice = settings.dictation
  const onChange = (dictation: Partial<typeof voice>): void =>
    void update({ dictation }).then(notifyDictationSettingsChanged)
  const catalog = models.catalog ?? []
  const selectedModel = catalog.find((m) => m.id === voice.sttModel)
  const state = models.states.find((s) => s.id === voice.sttModel)
  const locale = typeof navigator === 'undefined' ? undefined : navigator.language
  const ratingLanguage = speechModelRatingLanguage(voice.dictationLanguage, locale) ?? 'en'
  const setupModel = dictationSetupModel({
    catalog,
    selectedModelId: voice.sttModel,
    selectedState: state,
    ratingLanguage,
  })
  return (
    <VStack gap={6}>
      <DictationSection
        voice={voice}
        onChange={onChange}
        catalogLoaded={models.catalog !== null}
        model={selectedModel}
        state={state}
        setupModel={setupModel}
        onSetup={(sttModel) => {
          // Select and download first, so the download runs while the OS asks for the microphone.
          onChange({ sttModel })
          models.download(sttModel)
        }}
      />
      {models.catalog && (
        <SpeechModelSection
          voice={voice}
          onChange={onChange}
          catalog={catalog}
          states={models.states}
          models={models}
          ratingLanguage={ratingLanguage}
          selectedModel={selectedModel}
        />
      )}
      <MicrophoneSection
        voice={voice}
        onChange={onChange}
        readyModel={state?.status === 'ready' ? selectedModel : undefined}
      />
      <WordsSection voice={voice} onChange={onChange} />
      <CleanupSection voice={voice} onChange={onChange} />
      <AdvancedSection voice={voice} onChange={onChange} model={selectedModel} />
      {error && <Text type="supporting">{error}</Text>}
    </VStack>
  )
}
