import { copyFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { defineRunner } from '../../types'
import { saveAudio, scratchDir } from './audio-output'
import type { AudioRunnerDeps } from './ports'
import { MUSIC_FILE, MusicPayload } from './schemas'

const MUSIC_JOB = 'audio.music'
const MUSIC_STEP = 'Music is being made'

/** Generates (seeded) `music.wav`, or copies a library track (`ctx.elements.resolve`) as `music<source ext>`, into a new `audio` output. */
export const createMusicRunner = (deps: AudioRunnerDeps) =>
  defineRunner({
    kind: MUSIC_JOB,
    lane: 'audio',
    payload: MusicPayload,
    run: async (p, ctx) => {
      ctx.report({ step: MUSIC_STEP })
      const dir = await scratchDir(ctx)
      let file: string
      let summary: string
      if (p.source.kind === 'generated') {
        file = (
          await deps.music.generate({
            seconds: p.seconds,
            mood: p.source.mood,
            seed: p.source.seed,
            outFile: join(dir, MUSIC_FILE),
          })
        ).file
        summary = `${p.source.mood} music ready, ${p.seconds} s.`
      } else {
        const source = await ctx.elements.resolve(p.source.track)
        file = join(dir, `music${extname(source)}`)
        await copyFile(source, file)
        summary = `Library track ready: ${p.title}.`
      }
      return saveAudio(ctx, { sessionId: p.sessionId, title: p.title, files: [file], summary })
    },
  })
