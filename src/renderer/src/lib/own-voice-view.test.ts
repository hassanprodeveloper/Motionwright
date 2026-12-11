import { describe, expect, it } from 'vitest'
import { deleteVoicePrompt } from './own-voice-view'

describe('deleteVoicePrompt', () => {
  it('warns "In use by" naming where the voice is used', () => {
    expect(deleteVoicePrompt('Me', ['brand kit "Acme"']).body).toMatch(
      /^In use by brand kit "Acme"\. /,
    )
  })
  it('has no warning when nothing uses it', () => {
    expect(deleteVoicePrompt('Me').body).not.toMatch(/In use/)
  })
})
