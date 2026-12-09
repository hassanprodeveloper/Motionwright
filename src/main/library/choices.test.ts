import { describe, expect, it } from 'vitest'
import type { LibraryEntry } from '@shared/library'
import { PRESET_VOICES } from '@shared/library'
import {
  describeChoices,
  displayName,
  emptyChoices,
  isValidMusic,
  isValidVoice,
  musicOptions,
  voiceOptions,
} from './choices'
import type { AudioChoices } from './choices'

const entry = (id: string, name: string): LibraryEntry => ({
  id,
  name,
  file: 'a.mp3',
  seconds: 5,
  createdAt: 'x',
  source: 'upload',
})
const A = '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f'
const B = '4f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f'
const full: AudioChoices = {
  presets: [...PRESET_VOICES],
  recordings: [entry(A, 'My voice')],
  tracks: [entry(B, 'Loop')],
}

describe('voice and music options', () => {
  it('always offers No voiceover and None, even with an empty library and no module', () => {
    expect(voiceOptions(emptyChoices)).toEqual([{ value: '', label: 'No voiceover' }])
    expect(musicOptions(emptyChoices)).toEqual([
      { value: '', label: 'None' },
      { value: 'generated', label: 'Generated music' },
    ])
  })

  it('lists presets, then narration recordings, then tracks', () => {
    const voices = voiceOptions(full).map((o) => o.value)
    expect(voices[0]).toBe('')
    expect(voices).toContain('af_heart')
    expect(voices.at(-1)).toBe(`rec:${A}`)
    expect(voiceOptions(full).at(-1)?.label).toBe('My voice (narration recording)')
    expect(musicOptions(full).map((o) => o.value)).toEqual(['', 'generated', `track:${B}`])
  })
})

describe('validation', () => {
  it('accepts null, catalog ids and library ids, rejects anything else', () => {
    expect(isValidVoice(full, null)).toBe(true)
    expect(isValidVoice(full, 'af_heart')).toBe(true)
    expect(isValidVoice(full, `rec:${A}`)).toBe(true)
    expect(isValidVoice(full, `rec:${B}`)).toBe(false)
    expect(isValidVoice(full, 'zz_nobody')).toBe(false)
    expect(isValidMusic(full, 'generated')).toBe(true)
    expect(isValidMusic(full, `track:${B}`)).toBe(true)
    expect(isValidMusic(full, `track:${A}`)).toBe(false)
    expect(isValidMusic(emptyChoices, 'generated')).toBe(true)
  })
})

describe('describeChoices and displayName', () => {
  it('tells the agent which choices exist, even when there are no entries', () => {
    const text = describeChoices(emptyChoices)
    expect(text).toMatch(/No voiceover/)
    expect(text).toMatch(/generated/)
    expect(describeChoices(full)).toContain(`rec:${A}`)
    expect(describeChoices(full)).toContain('af_heart')
  })

  it('resolves display names for snapshots', () => {
    expect(displayName(full, 'voice', `rec:${A}`)).toBe('My voice')
    expect(displayName(full, 'voice', 'af_heart')).toBe('Heart')
    expect(displayName(full, 'music', 'generated')).toBe('Generated music')
    expect(displayName(full, 'music', `track:${B}`)).toBe('Loop')
    expect(displayName(full, 'music', null)).toBeUndefined()
    expect(displayName(emptyChoices, 'voice', `rec:${A}`)).toBeUndefined()
  })
})
