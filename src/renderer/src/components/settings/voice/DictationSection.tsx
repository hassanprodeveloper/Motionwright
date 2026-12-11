// Adapted from Orca src/renderer/src/components/settings/voice/VoiceDictationSettings.tsx (MIT, © 2026 Lovecast Inc.).
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import type { SpeechModelState } from '@shared/ipc/harness/contract-dictation'
import {
  dictationShortcutMode,
  dictationShortcutModeSettings,
} from '@shared/dictation/shortcut-mode'
import type { DictationShortcutMode } from '@shared/dictation/shortcut-mode'
import type { SpeechModelManifest } from '@shared/dictation/types'
import { invoke } from '../../../lib/ipc'
import {
  dictationModeDescription,
  dictationShortcutLabel,
  dictationStatus,
} from '../../../lib/voice-settings/dictation-status'
import { PERMISSION_TOASTS, toggleDictation } from '../../../lib/voice-settings/dictation-toggle'
import { SettingsCard } from '../SettingsCard'
import { SettingsRow } from '../SettingsRow'
import { ChoiceSegments } from './ChoiceSelector'
import type { VoiceSectionProps } from './voice-types'

const MODES = [
  { value: 'auto', label: 'Auto' },
  { value: 'hold', label: 'Hold' },
  { value: 'toggle', label: 'Toggle' },
]

type Props = VoiceSectionProps & {
  catalogLoaded: boolean
  model: SpeechModelManifest | undefined
  state: SpeechModelState | undefined
}

/** Dictation switch (asks for the microphone first), the fixed shortcut, and how it behaves. */
export function DictationSection({
  voice,
  onChange,
  catalogLoaded,
  model,
  state,
}: Props): ReactNode {
  const showToast = useToast()
  const [pending, setPending] = useState(false)
  const shortcut = dictationShortcutLabel(
    typeof navigator === 'undefined' ? '' : navigator.platform,
  )
  const mode = dictationShortcutMode(voice)
  const toggle = (): Promise<void> =>
    toggleDictation({
      enabled: voice.enabled,
      update: onChange,
      requestPermission: () => invoke('dictation:micPermission'),
      setPending,
      notify: (outcome) => {
        const { text, isError } = PERMISSION_TOASTS[outcome]
        showToast({ body: text, type: isError ? 'error' : 'info' })
      },
    })
  return (
    <SettingsCard>
      <SettingsRow
        title="Dictation"
        description={
          catalogLoaded
            ? dictationStatus({ enabled: voice.enabled, model, state, shortcut })
            : undefined
        }
        control={
          <Switch
            label="Dictation"
            isLabelHidden
            value={voice.enabled}
            isDisabled={pending}
            isLoading={pending}
            onChange={() => void toggle()}
          />
        }
      />
      <SettingsRow title="Shortcut" control={<Text type="label">{shortcut}</Text>} />
      <SettingsRow
        title="Mode"
        description={dictationModeDescription(mode, shortcut)}
        control={
          <ChoiceSegments
            label="Dictation mode"
            value={mode}
            choices={MODES}
            onChange={(next) =>
              onChange(dictationShortcutModeSettings(next as DictationShortcutMode))
            }
          />
        }
      />
    </SettingsCard>
  )
}
