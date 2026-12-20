import { describe, expect, it } from 'vitest'
import { AUDIO_SKILL } from './skill'

describe('spec 064 audio skill: the user brings a voiceover', () => {
  it('tells the agent a mentioned voice element is the voiceover, used as it is', () => {
    expect(AUDIO_SKILL).toContain('mentioned voice element')
    expect(AUDIO_SKILL).toMatch(/without asking which voice/)
  })
  it('keeps pack samples (pack-<id>) out of audio_use_recording', () => {
    expect(AUDIO_SKILL).toMatch(/pack-<id>[^.]*audio_voiceover/)
    expect(AUDIO_SKILL).toContain('audio_use_recording')
  })
  it('asks once for the spoken text when there is no script and no speech-to-text module', () => {
    expect(AUDIO_SKILL).toMatch(/ask once[^.]*what it says/i)
  })
  it('builds scenes to the recording times, not the other way round', () => {
    expect(AUDIO_SKILL).toMatch(/sentence times/)
  })
})
