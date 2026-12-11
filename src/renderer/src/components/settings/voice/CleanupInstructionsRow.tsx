// Adapted from Orca src/renderer/src/components/settings/voice/VoiceCleanupInstructionsSetting.tsx (MIT, © 2026 Lovecast Inc.).
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { TextArea } from '@astryxdesign/core/TextArea'
import { BUILT_IN_DICTATION_CLEANUP_INSTRUCTIONS } from '@shared/dictation/cleanup'
import { AppModal } from '../../AppModal'
import { SettingsRow } from '../SettingsRow'

/** The text to store: nothing when it is empty or the built-in text. */
export function instructionsToSave(text: string): string | undefined {
  const trimmed = text.trim()
  return trimmed && trimmed !== BUILT_IN_DICTATION_CLEANUP_INSTRUCTIONS ? trimmed : undefined
}

/** A summary row; Edit opens the built-in or saved text in a dialog. */
export function CleanupInstructionsRow(props: {
  /** Absent: the built-in instructions. */
  instructions: string | undefined
  onSave: (instructions: string | undefined) => void
}): ReactNode {
  const custom = props.instructions?.trim() ? props.instructions : undefined
  const [draft, setDraft] = useState<string | null>(null)
  const close = (): void => setDraft(null)
  return (
    <>
      <SettingsRow
        title="Instructions"
        description={
          custom
            ? 'Your own instructions.'
            : 'Built-in: fix punctuation, numbers and corrections. Keep my wording.'
        }
        control={
          <Button
            label="Edit"
            size="sm"
            onClick={() => setDraft(custom ?? BUILT_IN_DICTATION_CLEANUP_INSTRUCTIONS)}
          />
        }
      />
      <AppModal
        isOpen={draft !== null}
        onClose={close}
        title="Instructions"
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--spacing-2)' }}>
            <Button
              label="Reset"
              variant="ghost"
              onClick={() => setDraft(BUILT_IN_DICTATION_CLEANUP_INSTRUCTIONS)}
            />
            <Button label="Cancel" onClick={close} />
            <Button
              label="Save"
              variant="primary"
              onClick={() => {
                props.onSave(instructionsToSave(draft ?? ''))
                close()
              }}
            />
          </div>
        }
      >
        <TextArea
          label="Instructions"
          description="Leave empty for the built-in ones."
          value={draft ?? ''}
          onChange={setDraft}
        />
      </AppModal>
    </>
  )
}
