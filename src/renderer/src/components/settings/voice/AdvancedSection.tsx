// Adapted from Orca src/renderer/src/components/settings/voice/{VoiceSpeechGpuSetting,VoiceModelUnloadSetting}.tsx (MIT, © 2026 Lovecast Inc.).
import type { ReactNode } from 'react'
import { Switch } from '@astryxdesign/core/Switch'
import type { SpeechModelManifest } from '@shared/dictation/types'
import { unloadChoices, unloadPatch, unloadValue } from '../../../lib/voice-settings/choice-labels'
import { SettingsCard } from '../SettingsCard'
import { SettingsRow } from '../SettingsRow'
import { ChoiceSelector } from './ChoiceSelector'
import type { VoiceSectionProps } from './voice-types'

/** GPU use and how long an idle model stays loaded. */
export function AdvancedSection({
  voice,
  onChange,
  model,
}: VoiceSectionProps & { model: SpeechModelManifest | undefined }): ReactNode {
  const gpuOn = voice.speechGpu !== 'off'
  const isCloud = model !== undefined && model.provider !== 'local'
  return (
    <SettingsCard title="Advanced">
      <SettingsRow
        title="Use GPU"
        description="Turn off if dictation freezes your computer."
        control={
          <Switch
            label="Use GPU"
            isLabelHidden
            value={gpuOn}
            onChange={() => onChange({ speechGpu: gpuOn ? 'off' : 'auto' })}
          />
        }
      />
      <SettingsRow
        title="Keep model loaded"
        description={
          isCloud
            ? 'Cloud models run on the provider’s servers, so nothing stays loaded here.'
            : 'Dictation starts at once while it’s loaded.'
        }
        control={
          <ChoiceSelector
            label="Keep model loaded"
            value={unloadValue(voice)}
            choices={unloadChoices()}
            isDisabled={isCloud}
            onChange={(v) => onChange(unloadPatch(v))}
          />
        }
      />
    </SettingsCard>
  )
}
