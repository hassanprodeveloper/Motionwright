import { writeFile } from 'node:fs/promises'
import type { BrandVoice } from '@shared/brand-voice'
import type { Element } from '@shared/elements'
import { element } from '../studio/fakes'
import type { AudioRunnerDeps, AudioToolDeps, Transcriber } from './ports'
import { wavFile } from './stitch'

/** The id of the own voice the fake tool deps know (spoken as `own-<OWN_ID>`). */
export const OWN_ID = '3f2b8c1e-5a4d-4e6f-9a7b-1c2d3e4f5a6b'

/** Test fakes for the audio pack (spec 052). */
export const fakeToolDeps = (over: Partial<AudioToolDeps> = {}): AudioToolDeps => ({
  ownVoices: async () => [{ id: OWN_ID, name: 'My voice', seconds: 12 }],
  engineBlocker: async () => undefined,
  brandVoice: async () => undefined,
  ...over,
})

/** A `brandVoice` dep that returns `voice` and records each kit id it was asked for. */
export const kitVoice = (voice: BrandVoice | undefined) => {
  const asked: string[] = []
  const brandVoice: AudioToolDeps['brandVoice'] = async (kitId) => {
    asked.push(kitId)
    return voice
  }
  return { brandVoice, asked }
}

/** A narration recording (.m4a), a voice-pack sample and a music track in the library. */
export const libraryElements = (dir = '/library'): Element[] => [
  element({
    id: 'rec-1',
    kind: 'voice',
    name: 'My narration',
    file: `${dir}/rec-1.m4a`,
    seconds: 6,
  }),
  element({
    id: 'pack-af_heart',
    kind: 'voice',
    name: 'Heart sample',
    source: 'pack',
    file: `${dir}/pack-af_heart.wav`,
    seconds: 3,
  }),
  element({
    id: 'song-1',
    kind: 'music',
    name: 'Intro song',
    file: `${dir}/song-1.mp3`,
    seconds: 42,
  }),
]

export const TONE_RATE = 8000
/** A real mono 16-bit WAV of `seconds` at a constant level, for stitching tests. */
export const tone = (seconds: number, level = 1000): Buffer => {
  const pcm = Buffer.alloc(Math.round(seconds * TONE_RATE) * 2)
  for (let i = 0; i < pcm.length / 2; i += 1) pcm.writeInt16LE(level, i * 2)
  return wavFile(pcm, TONE_RATE)
}

export const fakeTranscriber: Transcriber = {
  transcribe: async () => [
    { text: 'Hello', start: 0, end: 0.5 },
    { text: 'there.', start: 0.5, end: 1.2 },
  ],
}

export const fakeRunnerDeps = (
  calls: string[] = [],
  over: Partial<AudioRunnerDeps> = {},
): AudioRunnerDeps => ({
  voice: async () => ({
    speak: async (r) => {
      calls.push(`speak:${r.voiceId}:${r.speed}`)
      await writeFile(r.outFile, 'RIFF')
      return {
        file: r.outFile,
        seconds: 4,
        sentences: [
          { text: 'Hello there.', start: 0, end: 1.5 },
          { text: 'Welcome to the launch.', start: 1.8, end: 4 },
        ],
      }
    },
  }),
  transcriber: async () => undefined,
  music: {
    generate: async (r) => {
      calls.push(`music:${r.mood}:${r.seconds}:${r.seed}`)
      await writeFile(r.outFile, 'RIFF')
      return { file: r.outFile }
    },
  },
  ...over,
})
