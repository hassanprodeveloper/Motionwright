// Adapted from Orca src/renderer/src/components/settings/voice/OpenAiCompatibleProviderDialog.tsx (MIT, © 2026 Lovecast Inc.).
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import type { OpenAiCompatibleSpeechProviderSummary } from '@shared/dictation/cloud'
import { invoke } from '../../../lib/ipc'
import { ipcErrorMessage } from '../../../lib/voice-settings/ipc-error'
import { sameEndpoint } from '../../../lib/voice-settings/cloud-provider'
import { AppModal } from '../../AppModal'

/** Base URL, model and optional key for an OpenAI-compatible transcription service. */
export function CompatibleProviderDialog(props: {
  isOpen: boolean
  onClose: () => void
  onSaved: () => void
}): ReactNode {
  const showToast = useToast()
  const [baseUrl, setBaseUrl] = useState('')
  const [model, setModel] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [saved, setSaved] = useState<OpenAiCompatibleSpeechProviderSummary | null>(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!props.isOpen) return
    let cancelled = false
    invoke('dictation:compatibleProvider').then(
      (summary) => {
        if (cancelled) return
        setApiKey('')
        setBaseUrl(summary?.baseUrl ?? '')
        setModel(summary?.model ?? '')
        setSaved(summary)
      },
      () => undefined,
    )
    return () => {
      cancelled = true
    }
  }, [props.isOpen])

  const canSave = !pending && baseUrl.trim() !== '' && model.trim() !== ''
  const keepsKey = saved?.hasApiKey === true && sameEndpoint(saved.baseUrl, baseUrl)
  const save = async (): Promise<void> => {
    if (!canSave) return
    setPending(true)
    try {
      await invoke('dictation:saveCompatibleProvider', {
        baseUrl: baseUrl.trim(),
        model: model.trim(),
        apiKey,
      })
      props.onSaved()
      props.onClose()
    } catch (error) {
      showToast({ body: ipcErrorMessage(error, 'Could not update the provider'), type: 'error' })
    }
    setPending(false)
  }
  return (
    <AppModal
      isOpen={props.isOpen}
      onClose={props.onClose}
      title="OpenAI-compatible provider"
      footer={
        <Button
          label="Save"
          variant="primary"
          isLoading={pending}
          isDisabled={!canSave}
          onClick={() => void save()}
        />
      }
    >
      <Text type="supporting" color="secondary">
        Audio goes to this service only while the OpenAI-compatible model is selected. It works with
        Groq, Mistral, OpenAI and local servers.
      </Text>
      <TextInput
        label="Base URL"
        value={baseUrl}
        placeholder="https://api.groq.com/openai/v1"
        isDisabled={pending}
        onChange={setBaseUrl}
      />
      <TextInput
        label="Model"
        value={model}
        placeholder="whisper-large-v3-turbo"
        isDisabled={pending}
        onChange={setModel}
      />
      <TextInput
        label="API Key"
        type="password"
        value={apiKey}
        placeholder={keepsKey ? 'Saved key kept' : 'Optional for local servers'}
        isDisabled={pending}
        onChange={setApiKey}
      />
    </AppModal>
  )
}
