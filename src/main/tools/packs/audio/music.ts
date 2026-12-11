import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import type { AudioToolDeps } from './ports'
import { Mood, elementOf } from './schemas'
import type { MusicPayload } from './schemas'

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

/** The same number for the same session, a different one for another session. */
const seedOf = (sessionId: string): number => {
  let h = 2166136261
  for (const ch of sessionId) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}

export const createMusic = (deps: AudioToolDeps) =>
  defineTool({
    manifest: musicManifest,
    input: MusicInput,
    run: async ({ title, source, mood, seconds, track }, ctx) => {
      void deps
      if (source === 'library' && track && !(await ctx.elements.get(track)))
        return {
          status: 'error',
          error: 'That music track is not in the library.',
          fix: 'Ask the user to pick a track, or use source "generated".',
        }
      const payload: MusicPayload = {
        sessionId: ctx.session.id,
        title,
        seconds,
        source:
          source === 'library' && track
            ? { kind: 'library', track }
            : { kind: 'generated', mood, seed: seedOf(ctx.session.id) },
      }
      const { jobId, position } = await ctx.enqueue({
        sessionId: ctx.session.id,
        lane: 'audio',
        kind: 'audio.music',
        payload,
        label: `Music: ${title}`,
        waitedOn: true,
      })
      return {
        status: 'queued',
        summary:
          'Music queued. End your turn now; you are resumed with the audio output when it is ready.',
        jobId,
        position,
      }
    },
  })
