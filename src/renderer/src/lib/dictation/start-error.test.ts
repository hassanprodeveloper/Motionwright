import { describe, expect, it } from 'vitest'
import {
  classifyDictationStartError,
  compactIpcErrorMessage,
  dictationStartFailureKind,
} from './start-error'

describe('dictation start errors', () => {
  it('unwraps Electron invoke errors', () => {
    expect(
      compactIpcErrorMessage("Error invoking remote method 'dictation:start': Error: boom"),
    ).toBe('boom')
  })

  it('classifies by what failed', () => {
    expect(classifyDictationStartError('Error: dictation_session_limit').kind).toBe('host')
    expect(classifyDictationStartError('NotAllowedError: Permission denied').kind).toBe(
      'microphone',
    )
    expect(classifyDictationStartError('voice_model_not_ready:not-downloaded').kind).toBe(
      'model-not-ready',
    )
    expect(classifyDictationStartError('Unknown model x').kind).toBe('unknown-model')
    expect(classifyDictationStartError('boom').kind).toBe('other')
  })

  it('offers retry with Open settings only for a model that could not load', () => {
    expect(dictationStartFailureKind('boom')).toBe('settings')
    expect(dictationStartFailureKind('NotAllowedError')).toBeNull()
    expect(dictationStartFailureKind('Microphone access is off')).toBeNull()
    expect(dictationStartFailureKind('dictation_model_busy')).toBeNull()
  })
})
