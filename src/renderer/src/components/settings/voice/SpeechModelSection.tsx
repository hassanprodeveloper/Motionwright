// Adapted from Orca src/renderer/src/components/settings/voice/VoiceSpeechModelSection.tsx (MIT, © 2026 Lovecast Inc.).
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Text } from '@astryxdesign/core/Text'
import type { SpeechModelState } from '@shared/ipc/harness/contract-dictation'
import type { SpeechModelManifest } from '@shared/dictation/types'
import {
  speechModelRows,
  speechModelTab,
  type SpeechModelTab,
} from '../../../lib/voice-settings/speech-model-rows'
import type { useVoiceModels } from '../../../lib/voice-settings/use-voice-models'
import { SettingsCard } from '../SettingsCard'
import { SettingsRow } from '../SettingsRow'
import { ChoiceSegments } from './ChoiceSelector'
import { CloudProviders, type CloudSetup } from './CloudProviders'
import { LanguageRow } from './LanguageRow'
import { SPEECH_MODEL_GRID, SpeechModelRow } from './SpeechModelRow'
import type { VoiceSectionProps } from './voice-types'

type Props = VoiceSectionProps & {
  catalog: SpeechModelManifest[]
  states: SpeechModelState[]
  models: ReturnType<typeof useVoiceModels>
  ratingLanguage: string
  selectedModel: SpeechModelManifest | undefined
}

const TABS = [
  { value: 'local', label: 'On this computer' },
  { value: 'cloud', label: 'Cloud' },
]

/** Where models run, the model table with its actions, cloud providers and the language. */
export function SpeechModelSection(props: Props): ReactNode {
  const { voice, onChange, catalog, states, models, ratingLanguage, selectedModel } = props
  const [chosenTab, setTab] = useState<SpeechModelTab | null>(null)
  const [setup, setSetup] = useState<CloudSetup | null>(null)
  const tab = chosenTab ?? (selectedModel ? speechModelTab(selectedModel) : 'local')
  const rows = speechModelRows(catalog, states, tab, ratingLanguage)
  const setUpCloud = (modelId: string): void => {
    const provider = catalog.find((m) => m.id === modelId)?.provider
    setSetup({ kind: provider === 'openai-compatible' ? 'compatible' : 'openai', modelId })
  }
  return (
    <SettingsCard title="Speech model">
      <SettingsRow
        title="Run models"
        control={
          <ChoiceSegments
            label="Where models run"
            value={tab}
            choices={TABS}
            onChange={(v) => setTab(v as SpeechModelTab)}
          />
        }
      />
      <div role="list" aria-label="Speech model">
        <div
          aria-hidden="true"
          style={{
            display: 'grid',
            gridTemplateColumns: SPEECH_MODEL_GRID,
            columnGap: 'var(--spacing-3)',
            padding: 'var(--spacing-2) var(--spacing-4)',
          }}
        >
          {['Model', 'Quality', tab === 'local' ? 'Size' : '', '', ''].map((h, i) => (
            <Text key={i} type="supporting" color="secondary">
              {h}
            </Text>
          ))}
        </div>
        {rows.map((row) => (
          <SpeechModelRow
            key={row.manifest.id}
            row={row}
            active={voice.sttModel === row.manifest.id}
            deleting={models.deleting.has(row.manifest.id)}
            onUse={(sttModel) => onChange({ sttModel })}
            onDownload={models.download}
            onCancel={models.cancel}
            onDelete={models.remove}
            onSetUpCloud={setUpCloud}
          />
        ))}
      </div>
      {tab === 'cloud' && (
        <CloudProviders
          voice={voice}
          onChange={onChange}
          setup={setup}
          onSetup={setSetup}
          selectedProvider={selectedModel?.provider}
          refreshModels={models.refresh}
        />
      )}
      <LanguageRow voice={voice} onChange={onChange} model={selectedModel} />
    </SettingsCard>
  )
}
