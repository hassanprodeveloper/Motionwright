// Adapted from Orca src/renderer/src/components/settings/voice/{VoicePane,speech-model-download}.tsx (MIT, © 2026 Lovecast Inc.).
import { useCallback, useEffect, useState } from 'react'
import { useToast } from '@astryxdesign/core/Toast'
import type { SpeechModelState } from '@shared/ipc/harness/contract-dictation'
import type { SpeechModelManifest } from '@shared/dictation/types'
import { invoke, onEvent } from '../ipc'
import { ipcErrorMessage } from './ipc-error'
import { withModelState } from './speech-model-rows'

/** The model catalog (null until main answers), every model's state, and the actions on a model. */
export function useVoiceModels() {
  const showToast = useToast()
  const [catalog, setCatalog] = useState<SpeechModelManifest[] | null>(null)
  const [states, setStates] = useState<SpeechModelState[]>([])
  const [deleting, setDeleting] = useState<ReadonlySet<string>>(new Set())

  const refresh = useCallback(async () => {
    try {
      setStates(await invoke('dictation:modelStates'))
    } catch {
      // The speech service may not be up yet; the table shows every model as not downloaded.
    }
  }, [])

  useEffect(() => {
    invoke('dictation:catalog').then(setCatalog, () => setCatalog([]))
    invoke('dictation:modelStates').then(setStates, () => undefined)
    return onEvent('dictation:modelState', (state) =>
      setStates((cur) => withModelState(cur, state)),
    )
  }, [refresh])

  const fail = useCallback(
    (title: string, error: unknown) =>
      showToast({ body: `${title} ${ipcErrorMessage(error, '')}`.trim(), type: 'error' }),
    [showToast],
  )

  const download = useCallback(
    (modelId: string): void => {
      void invoke('dictation:downloadModel', { modelId })
        .catch((e: unknown) => fail('Failed to download model.', e))
        .finally(refresh)
    },
    [fail, refresh],
  )
  const cancel = useCallback(
    (modelId: string): void => {
      void invoke('dictation:cancelDownload', { modelId }).finally(refresh)
    },
    [refresh],
  )
  const remove = useCallback(
    (modelId: string) => {
      setDeleting((cur) => new Set(cur).add(modelId))
      void invoke('dictation:deleteModel', { modelId })
        .then(refresh)
        .catch(() => showToast({ body: 'Failed to delete model.', type: 'error' }))
        .finally(() =>
          setDeleting((cur) => {
            const next = new Set(cur)
            next.delete(modelId)
            return next
          }),
        )
    },
    [refresh, showToast],
  )

  return { catalog, states, deleting, refresh, download, cancel, remove }
}
