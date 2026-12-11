// Adapted from Orca src/renderer/src/components/settings/voice/VoiceMicrophoneSetting.tsx (MIT, © 2026 Lovecast Inc.).
import { describe, expect, it } from 'vitest'
import { isMicrophonePermissionDenied, microphoneAccessErrorMessage } from './microphone-error'

const named = (name: string, message = ''): Error => Object.assign(new Error(message), { name })

describe('microphoneAccessErrorMessage', () => {
  it('explains a blocked microphone', () => {
    expect(isMicrophonePermissionDenied(named('NotAllowedError'))).toBe(true)
    expect(microphoneAccessErrorMessage(named('SecurityError'))).toMatch(/blocked/)
  })
  it('explains a missing microphone', () => {
    expect(microphoneAccessErrorMessage(named('NotFoundError'))).toMatch(/No microphone/)
  })
  it('passes other messages through, never "undefined"', () => {
    expect(microphoneAccessErrorMessage(named('X', 'busy'))).toBe(
      'Could not open the microphone. busy',
    )
    expect(microphoneAccessErrorMessage(undefined)).toBe('Could not open the microphone.')
    expect(microphoneAccessErrorMessage({ name: undefined })).toBe('Could not open the microphone.')
  })
})
