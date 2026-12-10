import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { notImplemented } from '../../../harness/not-implemented'
import { defineTool } from '../../types'
import type { AudioToolDeps } from './ports'
import { Mood, elementOf } from './schemas'

export const MusicInput = z
  .object({
    title: z.string().trim().min(1).max(80).default('Music'),
    source: z.enum(['generated', 'library']).default('generated'),
    mood: Mood.default('calm'),
    seconds: z.number().min(3).max(600),
    /** A music element from the library (an @-mention); needed when source is `library`. */
    track: elementOf('music').optional(),
  })
  .refine((v) => v.source !== 'library' || v.track !== undefined, {
    message: 'A library track needs track.',
    path: ['track'],
  })
export type MusicInput = z.infer<typeof MusicInput>

export const musicManifest = ToolManifest.parse({
  name: 'audio_music',
  pack: 'audio',
  version: '1.0.0',
  label: 'Queueing the music',
  summary:
    'Background music: generate a track of exact length by mood (calm, upbeat, dramatic) or use a library track.',
  description:
    'Queues a music job and returns at once; end your turn and you are resumed with the audio output. Generated music is made on this computer, needs nothing installed and is the same for the same session, mood and length. source=library uses a music track the user uploaded (track: the music element from the @-mention). Match seconds to the video length.',
  keywords: [
    'music',
    'soundtrack',
    'background',
    'track',
    'song',
    'mood',
    'beat',
    'audio',
    'score',
  ],
  examples: [
    'add some upbeat background music',
    'put calm music under the narration',
    'use my track @intro-song',
    'make a 30 second dramatic soundtrack',
  ],
  risk: 'local',
  async: true,
})

export const createMusic = (deps: AudioToolDeps) =>
  defineTool({
    manifest: musicManifest,
    input: MusicInput,
    run: async () => {
      void deps
      return notImplemented('audio_music')
    },
  })
