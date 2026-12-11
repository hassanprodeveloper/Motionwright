// Adapted from Orca src/renderer/src/components/dictation/dictation-toasts.ts (MIT, © 2026 Lovecast Inc.).
import { hostDictationErrorMessage } from '@shared/dictation/host-error-messages'

type DictationStartError = 'host' | 'microphone' | 'model-not-ready' | 'unknown-model' | 'other'

/** `settings` failures offer Open settings beside Retry. */
export type DictationFailureKind = 'settings' | 'transcribe'

/** Electron wraps a handler's message as "Error invoking remote method 'x': Error: message". */
export function compactIpcErrorMessage(message: string): string {
  return message
    .replace(/^Error invoking remote method '[^']*':\s*/, '')
    .replace(/^Error:\s*/, '')
    .trim()
}

export function classifyDictationStartError(message: string): {
  kind: DictationStartError
  detail: string
} {
  const detail = compactIpcErrorMessage(message)
  const kind: DictationStartError = hostDictationErrorMessage(detail)
    ? 'host'
    : message.includes('Permission') || message.includes('NotAllowed')
      ? 'microphone'
      : message.includes('not ready') || detail.startsWith('voice_model_not_ready')
        ? 'model-not-ready'
        : message.includes('Unknown model')
          ? 'unknown-model'
          : 'other'
  return { kind, detail }
}

/** A start that failed after recording began is a model that couldn't load; null keeps the toast. */
export function dictationStartFailureKind(message: string): DictationFailureKind | null {
  const { kind } = classifyDictationStartError(message)
  // Main's macOS mic check fails before any audio could be transcribed.
  if (kind === 'host' || kind === 'microphone' || message.includes('Microphone access')) {
    return null
  }
  return 'settings'
}
