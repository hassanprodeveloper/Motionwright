import { describe, expect, it } from 'vitest'
import { helpNote, youtubeHelpText } from './platform-view'

describe('helpNote', () => {
  it('says YouTube help on or off for YouTube destinations', () => {
    expect(helpNote('youtube-video', true)).toBe('YouTube help on')
    expect(helpNote('youtube-short', false)).toBe('YouTube help off')
  })
  it('shows nothing for other destinations or before the generation loads', () => {
    expect(helpNote('ad', true)).toBeUndefined()
    expect(helpNote(undefined, true)).toBeUndefined()
  })
})

describe('youtubeHelpText', () => {
  it('explains what the switch does and that it makes no request', () => {
    expect(youtubeHelpText(true)).toMatch(/hook and title/i)
    expect(youtubeHelpText(true)).toMatch(/no request|nothing is sent/i)
    expect(youtubeHelpText(false)).toMatch(/only from what you say/i)
  })
})
