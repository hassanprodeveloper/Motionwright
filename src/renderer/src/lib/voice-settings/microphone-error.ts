// Adapted from Orca src/renderer/src/components/settings/voice/VoiceMicrophoneSetting.tsx (MIT, © 2026 Lovecast Inc.).

function errorParts(error: unknown): { name: string; message: string } {
  if (!error || typeof error !== 'object') return { name: '', message: '' }
  const name = 'name' in error ? String(error.name ?? '') : ''
  const message = 'message' in error ? String(error.message ?? '').trim() : ''
  return { name, message }
}

export function isMicrophonePermissionDenied(error: unknown): boolean {
  const { name } = errorParts(error)
  return name === 'NotAllowedError' || name === 'SecurityError'
}

/** What the user sees when getUserMedia fails. */
export function microphoneAccessErrorMessage(error: unknown): string {
  const { name, message } = errorParts(error)
  if (isMicrophonePermissionDenied(error)) {
    return 'Microphone access is blocked. Grant it in your system settings, then try again.'
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No microphone was found. Connect one, then try again.'
  }
  return message ? `Could not open the microphone. ${message}` : 'Could not open the microphone.'
}
