// Adapted from Orca src/renderer/src/components/settings/voice/{VoicePane,OpenAiTranscriptionSettingsRow}.tsx (MIT, © 2026 Lovecast Inc.).
import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useToast } from '@astryxdesign/core/Toast'
import type { OpenAiCompatibleSpeechProviderSummary } from '@shared/dictation/cloud'
import { invoke } from '../../../lib/ipc'
import { ipcErrorMessage } from '../../../lib/voice-settings/ipc-error'
import { CloudProviderRows } from './CloudProviderRows'
import { CompatibleProviderDialog } from './CompatibleProviderDialog'
import { OpenAiKeyDialog } from './OpenAiKeyDialog'
import type { VoiceSectionProps } from './voice-types'

export type CloudSetup = { kind: 'openai' | 'compatible'; modelId: string | null }

type Props = VoiceSectionProps & {
  /** The model whose Add API key / Set up button was pressed; null when opened from a row here. */
  setup: CloudSetup | null
  /** The provider of the selected model, so removing its key also unselects it. */
  selectedProvider: string | undefined
  refreshModels: () => Promise<void>
  onSetup: (setup: CloudSetup | null) => void
}

/** The connected cloud providers, and the dialogs that connect them. */
export function CloudProviders(props: Props): ReactNode {
  const { onChange, setup, selectedProvider, refreshModels, onSetup } = props
  const showToast = useToast()
  const [key, setKey] = useState<{ configured: boolean; encrypted: boolean }>({
    configured: false,
    encrypted: true,
  })
  const [provider, setProvider] = useState<OpenAiCompatibleSpeechProviderSummary | null>(null)
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(false)

  const load = useCallback(async () => {
    await Promise.all([
      invoke('dictation:openAiKeyStatus').then(setKey, () => undefined),
      invoke('dictation:compatibleProvider').then(setProvider, () => undefined),
    ])
  }, [])
  useEffect(() => void load(), [load])

  const close = (): void => {
    onSetup(null)
    setDraft('')
  }
  const fail = (error: unknown, fallback: string): void => {
    showToast({ body: ipcErrorMessage(error, fallback), type: 'error' })
  }

  const saveKey = async (): Promise<void> => {
    setPending(true)
    try {
      await invoke('dictation:saveOpenAiKey', { apiKey: draft.trim() })
      if (setup?.modelId) onChange({ sttModel: setup.modelId })
      await Promise.all([load(), refreshModels()])
      close()
      showToast({ body: 'OpenAI API key saved' })
    } catch (error) {
      fail(error, 'Failed to save OpenAI API key')
    }
    setPending(false)
  }
  const clearKey = async (): Promise<void> => {
    setPending(true)
    try {
      await invoke('dictation:clearOpenAiKey')
      if (selectedProvider === 'openai') onChange({ sttModel: '' })
      await Promise.all([load(), refreshModels()])
      close()
      showToast({ body: 'OpenAI API key cleared' })
    } catch (error) {
      fail(error, 'Failed to clear OpenAI API key')
    }
    setPending(false)
  }
  const removeProvider = async (): Promise<void> => {
    try {
      await invoke('dictation:clearCompatibleProvider')
      if (selectedProvider === 'openai-compatible') onChange({ sttModel: '' })
      await Promise.all([load(), refreshModels()])
    } catch (error) {
      fail(error, 'Could not update the provider')
    }
  }

  return (
    <>
      <CloudProviderRows
        keyConfigured={key.configured}
        providerSaved={provider !== null}
        pending={pending}
        onSetup={onSetup}
        onClearKey={() => void clearKey()}
        onRemoveProvider={() => void removeProvider()}
      />
      <OpenAiKeyDialog
        isOpen={setup?.kind === 'openai'}
        configured={key.configured}
        encrypted={key.encrypted}
        apiKey={draft}
        pending={pending}
        onApiKeyChange={setDraft}
        onClose={close}
        onSave={() => void saveKey()}
        onClear={() => void clearKey()}
      />
      <CompatibleProviderDialog
        isOpen={setup?.kind === 'compatible'}
        onClose={close}
        onSaved={() => {
          if (setup?.modelId) onChange({ sttModel: setup.modelId })
          void Promise.all([load(), refreshModels()])
        }}
      />
    </>
  )
}
