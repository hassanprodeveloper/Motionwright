// Adapted from Orca src/renderer/src/components/settings/voice/speech-model-download.ts (MIT, © 2026 Lovecast Inc.).
import { describe, expect, it } from 'vitest'
import { ipcErrorMessage } from './ipc-error'

describe('ipcErrorMessage', () => {
  it('strips the Electron wrapper', () => {
    const error = new Error("Error invoking remote method 'dictation:x': Error: disk full")
    expect(ipcErrorMessage(error, 'fallback')).toBe('disk full')
  })
  it('falls back for empty or unknown errors', () => {
    expect(ipcErrorMessage(new Error(''), 'fallback')).toBe('fallback')
    expect(ipcErrorMessage(42, 'fallback')).toBe('fallback')
  })
})
