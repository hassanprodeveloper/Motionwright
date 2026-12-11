// Adapted from Orca src/renderer/src/components/settings/voice/{VoiceInputSettings,VoiceMicrophoneSetting,VoiceSilenceStopSetting}.tsx (MIT, © 2026 Lovecast Inc.).
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Selector } from '@astryxdesign/core/Selector'
import {
  silenceChoices,
  silencePatch,
  silenceValue,
} from '../../../lib/voice-settings/choice-labels'
import {
  isMicrophoneMissing,
  microphoneDeviceIdFromValue,
  microphoneOptions,
} from '../../../lib/voice-settings/microphone-devices'
import { useMicrophoneDevices } from '../../../lib/voice-settings/use-microphone-devices'
import { useMicrophoneTest } from '../../../lib/voice-settings/use-microphone-test'
import { SettingsCard } from '../SettingsCard'
import { SettingsRow } from '../SettingsRow'
import { ChoiceSelector } from './ChoiceSelector'
import type { SpeechModelManifest } from '@shared/dictation/types'
import type { VoiceSectionProps } from './voice-types'
import { VoiceMicrophoneTestPanel } from './VoiceMicrophoneTestPanel'

/** Input device, a recording test, and when to stop after silence. */
type Props = VoiceSectionProps & {
  /** The selected speech model, only when its files are ready. */
  readyModel: SpeechModelManifest | undefined
}

export function MicrophoneSection({ voice, onChange, readyModel }: Props): ReactNode {
  const { devices, devicesKnown, refreshDevices } = useMicrophoneDevices(voice.enabled)
  const test = useMicrophoneTest(voice.microphoneDeviceId, readyModel?.id ?? null)
  const input = {
    devices,
    devicesKnown,
    preferredDeviceId: voice.microphoneDeviceId,
    preferredDeviceLabel: voice.microphoneDeviceLabel,
  }
  const { options, selectedValue } = microphoneOptions(input)
  const missing = voice.enabled && isMicrophoneMissing(input)
  const pick = (value: string): void => {
    const deviceId = microphoneDeviceIdFromValue(value)
    if (!deviceId) return onChange({ microphoneDeviceId: null, microphoneDeviceLabel: null })
    const match = devices.find((d) => d.deviceId === deviceId)
    onChange({
      microphoneDeviceId: deviceId,
      microphoneDeviceLabel: match?.label ?? voice.microphoneDeviceLabel,
    })
  }
  return (
    <SettingsCard title="Microphone">
      <SettingsRow
        title="Input"
        description={
          missing
            ? `${voice.microphoneDeviceLabel || 'Your microphone'} isn’t connected. Using the system default until it’s back.`
            : 'Follows your system setting unless you pick one.'
        }
        control={
          <div style={{ display: 'flex', gap: 'var(--spacing-2)', alignItems: 'center' }}>
            <Selector
              label="Microphone"
              isLabelHidden
              size="sm"
              variant="secondary"
              options={options}
              value={selectedValue}
              onChange={(v) => v !== null && pick(v)}
              onClick={() => void refreshDevices()}
            />
            <Button
              label="Test"
              size="sm"
              isDisabled={test.busy}
              onClick={() => void test.start()}
            />
          </div>
        }
        detail={
          <VoiceMicrophoneTestPanel
            phase={test.phase}
            level={test.level}
            heard={test.heard}
            modelLabel={readyModel?.label ?? ''}
            onStop={test.stopRecording}
            onSkip={test.skip}
            onPlayAgain={test.play}
            onTestAgain={() => void test.start()}
          />
        }
      />
      <SettingsRow
        title="Stop after silence"
        description="Ends dictation when you stop talking."
        control={
          <ChoiceSelector
            label="Stop after silence"
            value={silenceValue(voice)}
            choices={silenceChoices()}
            onChange={(v) => onChange(silencePatch(v))}
          />
        }
      />
    </SettingsCard>
  )
}
