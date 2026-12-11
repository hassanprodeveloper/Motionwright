// Adapted from Orca src/renderer/src/components/settings/voice/VoiceCleanupTry.tsx (MIT, © 2026 Lovecast Inc.).
import { describe, expect, it } from 'vitest'
import { cleanupResultText } from './cleanup-result'

describe('cleanupResultText', () => {
  it('shows the cleaned text with agent, model and wait', () => {
    expect(
      cleanupResultText({
        status: 'cleaned',
        text: 'At five.',
        agentLabel: 'Claude',
        model: 'haiku',
        elapsedMs: 1234,
      }),
    ).toBe('After cleanup · Claude, haiku · 1.2 s: At five.')
  })
  it('explains every other outcome', () => {
    expect(cleanupResultText({ status: 'failed', reason: 'no engine' })).toBe(
      'Cleanup failed: no engine',
    )
    expect(cleanupResultText({ status: 'timed-out' })).toBe('Cleanup took too long.')
    expect(cleanupResultText({ status: 'off' })).toBe('AI cleanup is off.')
    expect(cleanupResultText({ status: 'canceled' })).toBe('Cleanup was canceled.')
  })
})
