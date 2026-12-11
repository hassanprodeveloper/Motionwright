// Adapted from Orca src/renderer/src/components/dictation/speech-model-update-target.ts (MIT, © 2026 Lovecast Inc.).
import type { DictationSettings } from '@shared/dictation/settings'
import type { SpeechModelManifest } from '@shared/dictation/types'
import type { SpeechModelState } from '@shared/ipc/harness/contract-dictation'

export type SpeechModelUpdateTarget = {
  /** The model to download: the selection itself. */
  model: SpeechModelManifest
  /** The retired model the selection replaced on load, still on disk. */
  retired?: SpeechModelManifest
}

export function isSpeechModelDownloading(state: SpeechModelState | undefined): boolean {
  return state?.status === 'downloading' || state?.status === 'extracting'
}

/** Only a ready model is known to dictate. */
export function isSpeechModelReady(state: SpeechModelState | undefined): boolean {
  return state?.status === 'ready'
}

/** Whether the selected local model still needs a download, and whether it replaced a retired one. */
export function findSpeechModelUpdateTarget(
  voice: Pick<DictationSettings, 'enabled' | 'sttModel'>,
  catalog: readonly SpeechModelManifest[],
  states: readonly SpeechModelState[],
): SpeechModelUpdateTarget | null {
  const model = catalog.find((m) => m.id === voice.sttModel)
  if (!voice.enabled || !model || model.provider !== 'local') return null
  const stateOf = (id: string): SpeechModelState | undefined => states.find((s) => s.id === id)
  if (isSpeechModelReady(stateOf(model.id))) return null
  // Settings load already moved the selection off the retired id, so find it by its files.
  const retired = catalog.find(
    (m) => m.replacedBy === model.id && stateOf(m.id)?.status === 'ready',
  )
  return retired ? { model, retired } : { model }
}
