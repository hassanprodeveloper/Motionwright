import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineRunner } from '../../types'
import { saveAudio, scratchDir, seconds1 } from './audio-output'
import { beatGrid } from './soundtrack-beats'
import { renderScore } from './soundtrack-render'
import type { Rendered, RenderOptions } from './soundtrack-render'
import { BEATS_FILE, SOUNDTRACK_FILE, SOUNDTRACK_RATE, SoundtrackPayload } from './soundtrack-score'
import type { Score } from './soundtrack-score'
import { stereoWav } from './soundtrack-wav'

export const SOUNDTRACK_JOB = 'audio.soundtrack'
export const SOUNDTRACK_STEP = 'Soundtrack is being rendered'

export type ScoreRenderer = (score: Score, opts: RenderOptions) => Promise<Rendered>

/** Renders a score to `soundtrack.wav` and `beats.json` in a new `audio` output. The renderer is a parameter for tests. */
export const createSoundtrackRunner = (render: ScoreRenderer = renderScore) =>
  defineRunner({
    kind: SOUNDTRACK_JOB,
    lane: 'audio',
    payload: SoundtrackPayload,
    run: async (p, ctx) => {
      ctx.report({ step: SOUNDTRACK_STEP, progress: 0 })
      const dir = await scratchDir(ctx)
      const out = await render(p.score, {
        signal: ctx.signal,
        onProgress: (fraction, step) => ctx.report({ step, progress: fraction * 0.95 }),
      })
      ctx.signal.throwIfAborted()
      const wav = join(dir, SOUNDTRACK_FILE)
      const beats = join(dir, BEATS_FILE)
      await writeFile(wav, stereoWav(out.left, out.right, SOUNDTRACK_RATE))
      await writeFile(beats, JSON.stringify(beatGrid(p.score)))
      return saveAudio(ctx, {
        sessionId: p.sessionId,
        title: p.title,
        files: [wav, beats],
        summary: `Soundtrack ready, ${seconds1(out.seconds)} s at ${p.score.bpm} bpm. beats.json has the beat times.`,
      })
    },
  })
