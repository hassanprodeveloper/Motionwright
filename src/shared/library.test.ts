import { describe, expect, it } from 'vitest'
import {
  EntryName,
  LibraryEntry,
  MusicSetting,
  VoiceSetting,
  isOwnVoice,
  musicIdOf,
  voiceIdOf,
} from './library'

const id = '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f'

describe('EntryName', () => {
  it('trims and keeps 1 to 60 characters', () => {
    expect(EntryName.parse('  My voice ')).toBe('My voice')
    expect(EntryName.safeParse('').success).toBe(false)
    expect(EntryName.safeParse('x'.repeat(61)).success).toBe(false)
    expect(EntryName.safeParse('x'.repeat(60)).success).toBe(true)
  })
})

describe('LibraryEntry', () => {
  it('needs an id, a file and positive seconds', () => {
    const ok = { id, name: 'a', file: 'a.mp3', seconds: 3, createdAt: 'x', source: 'upload' }
    expect(LibraryEntry.safeParse(ok).success).toBe(true)
    expect(LibraryEntry.safeParse({ ...ok, seconds: 0 }).success).toBe(false)
  })
  it('reads an old entry as a recording and tells own voices apart', () => {
    const ok = { id, name: 'a', file: 'a.wav', seconds: 3, createdAt: 'x', source: 'upload' }
    const old = LibraryEntry.parse(ok)
    expect(isOwnVoice(old)).toBe(false)
    const own = LibraryEntry.parse({ ...ok, kind: 'voice', rightsConfirmedAt: 'now' })
    expect(isOwnVoice(own)).toBe(true)
    expect(LibraryEntry.safeParse({ ...ok, kind: 'other' }).success).toBe(false)
  })
})

describe('setting ids', () => {
  it('accepts a recording or null for voice, and no longer a preset', () => {
    expect(VoiceSetting.safeParse('af_heart').success).toBe(false)
    expect(VoiceSetting.safeParse(`rec:${id}`).success).toBe(true)
    expect(VoiceSetting.safeParse(null).success).toBe(true)
    expect(VoiceSetting.safeParse('rec:nope').success).toBe(false)
    expect(voiceIdOf(`rec:${id}`)).toEqual({ kind: 'recording', id })
    expect(voiceIdOf('af_heart')).toEqual({ kind: 'removed', id: 'af_heart' })
  })
  it('accepts a catalogue sample voice and nothing else after sample:', () => {
    expect(VoiceSetting.safeParse('sample:arlo').success).toBe(true)
    expect(VoiceSetting.safeParse('sample:not-a-voice').success).toBe(false)
    expect(VoiceSetting.safeParse('sample:').success).toBe(false)
    expect(voiceIdOf('sample:arlo')).toEqual({ kind: 'sample', id: 'arlo' })
  })
  it('accepts an own voice as own:<uuid>', () => {
    expect(VoiceSetting.safeParse(`own:${id}`).success).toBe(true)
    expect(VoiceSetting.safeParse('own:nope').success).toBe(false)
    expect(voiceIdOf(`own:${id}`)).toEqual({ kind: 'own', id })
  })
  it('accepts generated, a track or null for music', () => {
    expect(MusicSetting.safeParse('generated').success).toBe(true)
    expect(MusicSetting.safeParse(`track:${id}`).success).toBe(true)
    expect(MusicSetting.safeParse('track:x').success).toBe(false)
    expect(musicIdOf('generated')).toEqual({ kind: 'generated' })
    expect(musicIdOf(`track:${id}`)).toEqual({ kind: 'track', id })
  })
})
