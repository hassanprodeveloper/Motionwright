// Adapted from Orca src/renderer/src/components/settings/voice/VoiceCleanupSettings.tsx (MIT, © 2026 Lovecast Inc.).
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Switch } from '@astryxdesign/core/Switch'
import { TextInput } from '@astryxdesign/core/TextInput'
import {
  DICTATION_CLEANUP_AGENT,
  dictationCorrectionWord,
  isDictationCleanupOn,
} from '@shared/dictation/cleanup'
import { SettingsCard } from '../SettingsCard'
import { SettingsRow } from '../SettingsRow'
import { ChoiceSelector } from './ChoiceSelector'
import { CleanupConsentDialog } from './CleanupConsentDialog'
import { CleanupInstructionsRow } from './CleanupInstructionsRow'
import { CleanupTry } from './CleanupTry'
import type { VoiceSectionProps } from './voice-types'

const MODELS = [
  { value: 'haiku', label: 'Haiku · Claude' },
  { value: 'sonnet', label: 'Sonnet · Claude' },
]

/** AI cleanup of dictated text: off by default, and asks before text first goes to Claude. */
export function CleanupSection({ voice, onChange }: VoiceSectionProps): ReactNode {
  const [asking, setAsking] = useState(false)
  const [wordDraft, setWordDraft] = useState<string | null>(null)
  const on = isDictationCleanupOn(voice)
  const saveWord = (): void => {
    if (wordDraft === null) return
    onChange({ dictationCorrectionWord: wordDraft.trim() })
    setWordDraft(null)
  }
  const toggle = (): void => {
    if (on) onChange({ aiCleanup: false })
    else if (voice.aiCleanupConsentAgent === DICTATION_CLEANUP_AGENT) onChange({ aiCleanup: true })
    else setAsking(true)
  }
  return (
    <>
      <SettingsCard title="Cleanup">
        <SettingsRow
          title="AI cleanup"
          description="Fixes punctuation, numbers and spoken corrections before text lands. Sends the text to Claude, never audio."
          control={<Switch label="AI cleanup" isLabelHidden value={on} onChange={toggle} />}
        />
        {on && (
          <SettingsRow
            title="Agent and model"
            description="Runs on this computer. A small, fast model keeps the wait short."
            control={
              <ChoiceSelector
                label="Agent and model"
                value={voice.aiCleanupModel}
                choices={MODELS}
                onChange={(aiCleanupModel) => onChange({ aiCleanupModel })}
              />
            }
          />
        )}
        {on && (
          <SettingsRow
            title="Correction word"
            description={`Say it to take back what you just said: “at four, ${dictationCorrectionWord(voice) || 'scratch that'}, at five”.`}
            control={
              <div onBlur={saveWord}>
                <TextInput
                  label="Correction word"
                  isLabelHidden
                  size="sm"
                  value={wordDraft ?? dictationCorrectionWord(voice)}
                  placeholder="None"
                  onChange={setWordDraft}
                  onEnter={saveWord}
                />
              </div>
            }
          />
        )}
        {on && (
          <CleanupInstructionsRow
            instructions={voice.aiCleanupInstructions}
            onSave={(aiCleanupInstructions) => onChange({ aiCleanupInstructions })}
          />
        )}
        {on && (
          <SettingsRow
            title="Try it"
            description="Check your settings on a sample."
            detail={<CleanupTry />}
          />
        )}
      </SettingsCard>
      <CleanupConsentDialog
        isOpen={asking}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false)
          onChange({ aiCleanup: true, aiCleanupConsentAgent: DICTATION_CLEANUP_AGENT })
        }}
      />
    </>
  )
}
