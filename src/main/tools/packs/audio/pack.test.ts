import { describe, expect, it } from 'vitest'
import { PackManifest, SUMMARY_MAX, ToolManifest } from '@shared/tools/manifest'
import { createAudioPack } from './index'
import { MusicInput } from './music'
import { liveAudioRunnerDeps, liveAudioToolDeps } from './ports'
import { MusicPayload, VoiceoverPayload } from './schemas'
import { UseRecordingInput } from './use-recording'
import { VoiceoverInput } from './voiceover'

const pack = createAudioPack(liveAudioToolDeps, liveAudioRunnerDeps)
const byName = (n: string) => pack.tools.find((t) => t.manifest.name === n)?.manifest

describe('audio pack contract (spec 052)', () => {
  it('AC-1: every manifest is valid, versioned 1.0.0, audio_-prefixed, non-core, with ≥2 examples', () => {
    expect(PackManifest.safeParse(pack.manifest).success).toBe(true)
    expect(pack.tools.map((t) => t.manifest.name).sort()).toEqual([
      'audio_captions',
      'audio_list_voices',
      'audio_music',
      'audio_soundtrack',
      'audio_use_recording',
      'audio_voiceover',
    ])
    for (const t of pack.tools) {
      expect(ToolManifest.safeParse(t.manifest).success).toBe(true)
      expect(t.manifest.pack).toBe('audio')
      expect(t.manifest.version).toBe('1.0.0')
      expect(t.manifest.core).toBe(false)
      expect(t.manifest.label.length).toBeGreaterThanOrEqual(3)
      expect(t.manifest.summary.length).toBeLessThanOrEqual(SUMMARY_MAX)
      expect(t.manifest.examples.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('AC-13: voiceover, recording and music are async jobs on the audio lane; only voiceover needs the voice engine', () => {
    expect(byName('audio_voiceover')?.async).toBe(true)
    expect(byName('audio_use_recording')?.async).toBe(true)
    expect(byName('audio_use_recording')?.requires).toEqual([])
    expect(byName('audio_music')?.async).toBe(true)
    expect(byName('audio_captions')?.async).toBe(false)
    expect(byName('audio_voiceover')?.requires).toEqual([{ kind: 'module', id: 'voice-engine' }])
    expect(byName('audio_music')?.requires).toEqual([])
    expect(pack.runners?.map((r) => [r.kind, r.lane])).toEqual([
      ['audio.voiceover', 'audio'],
      ['audio.recording', 'audio'],
      ['audio.music', 'audio'],
      ['audio.soundtrack', 'audio'],
    ])
  })

  it('AC-13: voiceover input needs lines or a script; lines carry delivery and pause', () => {
    expect(VoiceoverInput.safeParse({}).success).toBe(false)
    expect(VoiceoverInput.safeParse({ script: 'Hi there.' }).success).toBe(true)
    expect(
      VoiceoverInput.safeParse({ lines: [{ text: 'Hi.', delivery: 'warm', pause: 'beat' }] })
        .success,
    ).toBe(true)
    expect(VoiceoverInput.safeParse({ lines: [{ text: 'Hi.', delivery: 'angry' }] }).success).toBe(
      false,
    )
    expect(
      VoiceoverInput.safeParse({ lines: Array.from({ length: 601 }, () => ({ text: 'a' })) })
        .success,
    ).toBe(false)
  })

  it('AC-13: music input is 3-600 s, and a library source needs a music element', () => {
    expect(MusicInput.parse({ seconds: 30 })).toMatchObject({ source: 'generated', mood: 'calm' })
    expect(MusicInput.safeParse({ seconds: 2 }).success).toBe(false)
    expect(MusicInput.safeParse({ seconds: 30, source: 'library' }).success).toBe(false)
    const track = { id: 'song-1', kind: 'music' }
    expect(MusicInput.safeParse({ seconds: 30, source: 'library', track }).success).toBe(true)
    expect(
      MusicInput.safeParse({ seconds: 30, source: 'library', track: { ...track, kind: 'voice' } })
        .success,
    ).toBe(false)
    expect(UseRecordingInput.safeParse({ recording: { id: 'rec-1', kind: 'voice' } }).success).toBe(
      true,
    )
    expect(UseRecordingInput.safeParse({ recording: { id: 'img', kind: 'image' } }).success).toBe(
      false,
    )
    expect(
      MusicPayload.safeParse({
        sessionId: crypto.randomUUID(),
        title: 'M',
        seconds: 30,
        source: { kind: 'generated', mood: 'calm', seed: 1 },
      }).success,
    ).toBe(true)
    expect(
      VoiceoverPayload.safeParse({
        sessionId: crypto.randomUUID(),
        title: 'V',
        script: 'Hi.',
        voice: 'af_heart',
        speed: 1,
      }).success,
    ).toBe(true)
  })

  it('AC-32: the skill names every audio tool', () => {
    for (const t of pack.tools) expect(pack.skill).toContain(t.manifest.name)
  })
})
