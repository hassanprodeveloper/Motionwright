// Adapted from Orca src/renderer/src/components/settings/voice/VoiceDictationSettings.tsx (MIT, © 2026 Lovecast Inc.).
import type { SpeechModelManifest } from '@shared/dictation/types'
import { describe, expect, it } from 'vitest'
import {
  dictationModeDescription,
  dictationShortcutLabel,
  dictationStatus,
} from './dictation-status'

const model = { label: 'Parakeet' } as SpeechModelManifest

describe('dictation status', () => {
  it('shows Ctrl+E on Windows and ⌘E elsewhere', () => {
    expect(dictationShortcutLabel('win32')).toBe('Ctrl+E')
    expect(dictationShortcutLabel('darwin')).toBe('⌘E')
  })
  it('says what to do next', () => {
    const base = { enabled: false, shortcut: '⌘E' }
    expect(dictationStatus({ ...base, model: undefined, state: undefined })).toMatch(
      /Download a speech model/,
    )
    expect(dictationStatus({ ...base, model, state: { id: 'p', status: 'downloading' } })).toBe(
      'Works once Parakeet finishes downloading.',
    )
    expect(dictationStatus({ ...base, model, state: { id: 'p', status: 'ready' } })).toBe(
      'Turn on to dictate with ⌘E in any pane.',
    )
    expect(
      dictationStatus({ ...base, enabled: true, model, state: { id: 'p', status: 'ready' } }),
    ).toBe('Press ⌘E in any pane.')
  })
  it('describes each mode', () => {
    expect(dictationModeDescription('hold', '⌘E')).toBe('Talk while you hold ⌘E.')
    expect(dictationModeDescription('auto', '⌘E')).toContain('Tap ⌘E')
  })
})
