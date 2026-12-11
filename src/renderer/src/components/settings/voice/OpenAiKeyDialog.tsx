// Adapted from Orca src/renderer/src/components/settings/voice/OpenAiTranscriptionKeyDialog.tsx (MIT, © 2026 Lovecast Inc.).
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { AppModal } from '../../AppModal'

/** The OpenAI key for cloud transcription; saving verifies it first, in main. */
export function OpenAiKeyDialog(props: {
  isOpen: boolean
  configured: boolean
  apiKey: string
  pending: boolean
  encrypted: boolean
  onApiKeyChange: (value: string) => void
  onClose: () => void
  onSave: () => void
  onClear: () => void
}): ReactNode {
  const { configured, apiKey, pending } = props
  return (
    <AppModal
      isOpen={props.isOpen}
      onClose={props.onClose}
      title="OpenAI transcription"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--spacing-2)' }}>
          {configured && <Button label="Clear key" isDisabled={pending} onClick={props.onClear} />}
          <Button
            label="Save key"
            variant="primary"
            isLoading={pending}
            isDisabled={!apiKey.trim()}
            onClick={props.onSave}
          />
        </div>
      }
    >
      <Text type="supporting" color="secondary">
        Audio is sent to OpenAI only when an OpenAI speech model is selected.
      </Text>
      <TextInput
        label="API key"
        type="password"
        value={apiKey}
        placeholder={configured ? 'API key configured' : 'sk-...'}
        isDisabled={pending}
        onChange={props.onApiKeyChange}
        onEnter={() => apiKey.trim() && props.onSave()}
      />
      <Text type="supporting" color="secondary">
        {props.encrypted
          ? 'The key is stored encrypted on this computer.'
          : 'The system keychain is unavailable, so the key is stored without encryption.'}
      </Text>
    </AppModal>
  )
}
