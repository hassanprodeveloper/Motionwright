// Adapted from Orca src/renderer/src/components/settings/voice/VoicePane.tsx (MIT, © 2026 Lovecast Inc.).
import type { SpeechModelState } from '@shared/ipc/harness/contract-dictation'
import type { SpeechModelManifest } from '@shared/dictation/types'
import { suggestSpeechModel } from '@shared/dictation/suggestion'
import { isSpeechModelDownloading } from './speech-model-rows'

/**
 * The model the one-click setup would use, offered only while dictation has no ready,
 * updatable or downloading model of its own.
 */
export function dictationSetupModel(input: {
  catalog: readonly SpeechModelManifest[]
  selectedModelId: string
  selectedState: SpeechModelState | undefined
  ratingLanguage: string
}): SpeechModelManifest | undefined {
  const { catalog, selectedModelId, selectedState, ratingLanguage } = input
  if (selectedState?.status === 'ready' || isSpeechModelDownloading(selectedState)) {
    return undefined
  }
  // No machine info in the window, so the fast pick stands in for the accuracy pick.
  return suggestSpeechModel(catalog, ratingLanguage, { selectedModelId, favorAccuracy: false })
}
