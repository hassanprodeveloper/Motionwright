import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { defineRunner } from '../../types'
import type { JobRunner } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { requireModule } from '../../../verify/modules'
import { sentencesFromWords } from '../audio/align'
import type { Transcriber } from '../audio/ports'
import { TIMINGS_FILE } from '../audio/schemas'
import type { VoiceoverTimings } from '../audio/schemas'
import { footagePath } from './broll-source'
import { VideoTranscribePayload } from './broll-inputs'
import { splitLines } from './broll-timing'

export const VIDEO_TRANSCRIBE_KIND = 'video.transcribe'
export const NO_SPEECH_MODULE =
  'The speech-to-text module is not installed. Install it in the app (Modules), then try again.'

const t1 = (n: number): string => String(Number(n.toFixed(1)))

/**
 * `video.transcribe`: extracts mono 16 kHz speech from the footage with ffmpeg, runs the transcriber (Whisper,
 * offline) and saves an audio output (`speech.wav` + `timings.json`, the same shape as a recording) so the
 * word times also feed captions. The summary lists the lines with their times.
 */
export const createVideoTranscribeRunner = (
  host: CreativeHost,
  transcriber: () => Promise<Transcriber | undefined>,
): JobRunner =>
  defineRunner({
    kind: VIDEO_TRANSCRIBE_KIND,
    lane: 'render',
    payload: VideoTranscribePayload,
    run: async (p, ctx) => {
      const ffmpeg = await requireModule(ctx.modulePath, 'ffmpeg')
      if (!ffmpeg.ok) throw new Error(ffmpeg.error)
      const heard = await transcriber()
      if (!heard) throw new Error(NO_SPEECH_MODULE)
      ctx.report({ step: 'Pulling out the speech' })
      const source = await footagePath(ctx, p.sessionId, p.source, ['video', 'audio'])
      const dir = join(ctx.sessionDir, 'tmp', randomUUID())
      await mkdir(dir, { recursive: true })
      const wav = join(dir, 'speech.wav')
      const r = await host.run(
        { file: ffmpeg.path, args: ['-y', '-i', source, '-vn', '-ac', '1', '-ar', '16000', wav] },
        { signal: ctx.signal },
      )
      if (r.code !== 0)
        throw new Error(
          `ffmpeg could not read the sound: ${r.stderr.trim().split('\n').at(-1) ?? ''}`,
        )
      ctx.report({ step: 'Transcribing', progress: 0.3 })
      const words = await heard.transcribe(wav, { signal: ctx.signal })
      const last = words.at(-1)
      if (!last) throw new Error('No speech was found in the recording.')
      const timings: VoiceoverTimings = {
        seconds: last.end,
        sentences: sentencesFromWords(words),
        words,
        precision: 'word',
        transcript: words.map((w) => w.text).join(' '),
      }
      const file = join(dir, TIMINGS_FILE)
      await writeFile(file, JSON.stringify(timings), 'utf8')
      const out = await ctx.outputs.create({
        sessionId: p.sessionId,
        kind: 'audio',
        title: p.title,
        files: [wav, file],
      })
      const lines = splitLines(words)
        .map((l) => `${t1(l.start)}-${t1(l.end)} s: ${l.text}`)
        .join('\n')
      return {
        summary: `Transcribed ${String(words.length)} words, speech ends at ${t1(last.end)} s.\n${lines}\nPlan the graphics line by line; a graphic starts 0.2 s before the word it shows.`,
        handles: [{ outputId: out.id, versionId: out.current }],
      }
    },
  })
