// Adapted from Orca src/renderer/src/components/settings/voice/OpenAiTranscriptionSettingsRow.tsx (MIT, © 2026 Lovecast Inc.).
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { SettingsRow } from '../SettingsRow'
import type { CloudSetup } from './CloudProviders'

/** One row per connected cloud provider, with Replace/Edit and Disconnect. */
export function CloudProviderRows(props: {
  keyConfigured: boolean
  providerSaved: boolean
  pending: boolean
  onSetup: (setup: CloudSetup) => void
  onClearKey: () => void
  onRemoveProvider: () => void
}): ReactNode {
  const { keyConfigured, providerSaved, pending, onSetup, onClearKey, onRemoveProvider } = props
  return (
    <>
      {keyConfigured && (
        <SettingsRow
          title="OpenAI transcription"
          description="Connected. API key configured for cloud speech-to-text models."
          control={
            <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
              <Button
                label="Replace key"
                size="sm"
                onClick={() => onSetup({ kind: 'openai', modelId: null })}
              />
              <Button
                label="Disconnect OpenAI API key"
                size="sm"
                variant="ghost"
                isDisabled={pending}
                onClick={onClearKey}
              />
            </div>
          }
        />
      )}
      {providerSaved && (
        <SettingsRow
          title="OpenAI-compatible provider"
          description="Connected. Base URL and model saved for the OpenAI-compatible model."
          control={
            <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
              <Button
                label="Edit"
                size="sm"
                onClick={() => onSetup({ kind: 'compatible', modelId: null })}
              />
              <Button
                label="Remove OpenAI-compatible provider"
                size="sm"
                variant="ghost"
                onClick={onRemoveProvider}
              />
            </div>
          }
        />
      )}
    </>
  )
}
