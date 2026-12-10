import { describe, expect, it } from 'vitest'
import type { LibraryEntry } from '@shared/library'
import { findVoiceSample, VOICE_SAMPLES } from '@shared/voice-samples'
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
  samples: VOICE_SAMPLES.slice(0, 2),
  recordings: [entry(A, 'My voice')],
  ownVoices: [],
  tracks: [entry(B, 'Loop')],
}
const C = '5f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f'
const withOwn: AudioChoices = { ...full, ownVoices: [{ ...entry(C, 'Ana'), kind: 'voice' }] }

describe('voice and music options', () => {
  it('always offers No voiceover and None, even with an empty library and no module', () => {
    expect(voiceOptions(emptyChoices)).toEqual([{ value: '', label: 'No voiceover' }])
    expect(musicOptions(emptyChoices)).toEqual([
      { value: '', label: 'None' },
      { value: 'generated', label: 'Generated music' },
    ])
  })

  it('lists samples, then narration recordings, then tracks', () => {
    const voices = voiceOptions(full).map((o) => o.value)
    expect(voices[0]).toBe('')
    expect(voices).toContain('sample:arlo')
    expect(voices).not.toContain('af_heart')
    expect(voices.at(-1)).toBe(`rec:${A}`)
    expect(voiceOptions(full).at(-1)?.label).toBe('My voice (narration recording)')
    expect(musicOptions(full).map((o) => o.value)).toEqual(['', 'generated', `track:${B}`])
  })
})

describe('sample voices', () => {
  const arlo = findVoiceSample('arlo')
  if (!arlo) throw new Error('catalogue lacks arlo')
  it('lists samples with a clear label, before the recordings', () => {
    const opts = voiceOptions(full)
    const i = opts.findIndex((o) => o.value === `sample:${arlo.id}`)
    expect(opts[i]?.label).toBe(`Voice sample: ${arlo.name} (${arlo.style}, ${arlo.useCase})`)
    expect(opts[i + 2]?.value).toBe(`rec:${A}`)
  })
  it('accepts catalogue samples and names them in snapshots', () => {
    expect(isValidVoice(emptyChoices, `sample:${arlo.id}`)).toBe(true)
    expect(isValidVoice(full, 'sample:nobody')).toBe(false)
    expect(displayName(full, 'voice', `sample:${arlo.id}`)).toBe(arlo.name)
  })
  it('tells the agent sample voices are spoken by the engine and are slow', () => {
    expect(describeChoices(full)).toContain(`sample:${arlo.id} = Voice sample: ${arlo.name}`)
    expect(describeChoices(full)).not.toContain('cannot be spoken')
    expect(describeChoices(full)).toMatch(/voice engine.*minutes.*short/)
    expect(describeChoices(emptyChoices)).not.toContain('voice engine')
  })
})

describe('validation', () => {
  it('accepts null, catalog ids and library ids, rejects anything else', () => {
    expect(isValidVoice(full, null)).toBe(true)
    expect(isValidVoice(full, 'af_heart')).toBe(false)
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
    expect(describeChoices(full)).not.toContain('af_heart')
    expect(describeChoices(full)).not.toMatch(/preset/i)
  })

  it('resolves display names for snapshots', () => {
    expect(displayName(full, 'voice', `rec:${A}`)).toBe('My voice')
    expect(displayName(full, 'voice', 'af_heart')).toBeUndefined()
    expect(displayName(full, 'music', 'generated')).toBe('Generated music')
    expect(displayName(full, 'music', `track:${B}`)).toBe('Loop')
    expect(displayName(full, 'music', null)).toBeUndefined()
    expect(displayName(emptyChoices, 'voice', `rec:${A}`)).toBeUndefined()
  })
})

describe('own voices', () => {
  it('lists them as My voice: <name> between the samples and the recordings', () => {
    const opts = voiceOptions(withOwn)
    const i = opts.findIndex((o) => o.value === `own:${C}`)
    expect(opts[i]?.label).toBe('My voice: Ana')
    expect(opts[i - 1]?.value.startsWith('sample:')).toBe(true)
    expect(opts[i + 1]?.value).toBe(`rec:${A}`)
  })
  it('accepts only own voices that exist, and names them in snapshots', () => {
    expect(isValidVoice(withOwn, `own:${C}`)).toBe(true)
    expect(isValidVoice(full, `own:${C}`)).toBe(false)
    expect(isValidVoice(withOwn, `rec:${C}`)).toBe(false)
    expect(displayName(withOwn, 'voice', `own:${C}`)).toBe('My voice: Ana')
    expect(displayName(full, 'voice', `own:${C}`)).toBeUndefined()
  })
  it('tells the agent about them and that they are spoken by the voice engine', () => {
    expect(describeChoices(withOwn)).toContain(`own:${C} = My voice: Ana`)
    expect(describeChoices(withOwn)).toMatch(/voice engine.*minutes.*short/)
  })
})
