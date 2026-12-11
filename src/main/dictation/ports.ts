import type { DictationSettings } from '@shared/dictation/settings'
import type { SpeechModelProvider } from '@shared/dictation/types'

/**
 * Seams between the speech service (slice 1, `src/main/dictation/`) and the cloud / cleanup services
 * (slices 5 and 6, `src/main/dictation/cloud`, `src/main/dictation/cleanup`). Mirrors Orca's
 * `OpenAiTranscriptionSession` and `resolveCloudTranscriptionTarget` (MIT, © 2026 Lovecast Inc.).
 */

/** One cloud dictation: audio is buffered locally and uploaded once at `finish`. */
export type CloudTranscriptionSession = {
  /** true when this chunk filled the upload cap (the renderer then stops). */
  feedAudio: (samples: Float32Array, sampleRate: number) => boolean
  /** Uploads the buffered audio and resolves with the transcript. */
  finish: () => Promise<string>
  cancel: () => void
}

export type CloudTranscription = {
  /** Whether a key (OpenAI) or provider (compatible) is saved for this provider. */
  hasCredentials: (provider: SpeechModelProvider) => Promise<boolean>
  /** `language`: the ISO code to send, or undefined for auto-detect. */
  startSession: (modelId: string, language: string | undefined) => CloudTranscriptionSession
}

/** Reads the current dictation settings (main's settings snapshot). */
export type DictationSettingsSource = () => DictationSettings
