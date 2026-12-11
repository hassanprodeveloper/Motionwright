// Adapted from Orca src/shared/speech/models/speech-model-retirement.ts (MIT, © 2026 Lovecast Inc.).
import type { SpeechModelState } from '../ipc/harness/contract-dictation'
import type { SpeechModelManifest } from './types'

/** The start error for a model that can't run yet; the renderer maps every `voice_model_not_ready:` to setup. */
export function speechModelNotReadyError(state: SpeechModelState): string {
  return `voice_model_not_ready:${state.status}`
}

export function isOfferedSpeechModel(manifest: SpeechModelManifest): boolean {
  return manifest.replacedBy === undefined
}
