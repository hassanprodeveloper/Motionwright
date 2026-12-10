import { copyFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { defineRunner } from '../../types'
import { sentencesFromWords, spreadSentences, wordsFromSentences } from './align'
import { saveAudio, scratchDir, seconds1 } from './audio-output'
import type { AudioRunnerDeps } from './ports'
import { RECORDING_BASENAME, RecordingPayload, TIMINGS_FILE } from './schemas'
import type { VoiceoverTimings } from './schemas'
import { NO_WHISPER_WARNING } from './use-recording'

const RECORDING_JOB = 'audio.recording'
const RECORDING_STEP = 'Recording is being timed'

/**
 * Resolves the voice element (`ctx.elements.resolve`), copies it as `recording<source ext>` (no re-encode)
 * with `timings.json`: words from the transcriber when installed; else sentences of `script` spread over
 * the length (precision `sentence`) or length only (`none`), and the summary carries `NO_WHISPER_WARNING`.
 * Length = the element's `seconds` (W7 resolver), never ffprobe.
 */
export const createRecordingRunner = (deps: AudioRunnerDeps) =>
  defineRunner({
    kind: RECORDING_JOB,
    lane: 'audio',
    payload: RecordingPayload,
    run: async (p, ctx) => {
      ctx.report({ step: RECORDING_STEP })
      const element = await ctx.elements.get(p.recording)
      const source = await ctx.elements.resolve(p.recording)
      const length = element?.seconds
      if (!length)
        throw new Error('The length of that recording is not known, so it cannot be timed.')
      const dir = await scratchDir(ctx)
      const copy = join(dir, `${RECORDING_BASENAME}${extname(source)}`)
      await copyFile(source, copy)
      const heard = await (await deps.transcriber())?.transcribe(copy)
      let timings: VoiceoverTimings
      if (heard) {
        const sentences = sentencesFromWords(heard)
        timings = {
          seconds: length,
          sentences,
          words: heard,
          precision: 'word',
          transcript: heard.map((w) => w.text).join(' '),
        }
      } else if (p.script) {
        const sentences = spreadSentences(p.script, length)
        timings = {
          seconds: length,
          sentences,
          words: wordsFromSentences(sentences),
          precision: 'sentence',
        }
      } else timings = { seconds: length, sentences: [], words: [], precision: 'none' }
      const timingsFile = join(dir, TIMINGS_FILE)
      await writeFile(timingsFile, JSON.stringify(timings), 'utf8')
      const times = timings.sentences
        .map((s) => `${seconds1(s.start)}-${seconds1(s.end)} s: ${s.text}`)
        .join('\n')
      const warning = heard ? '' : `\n${NO_WHISPER_WARNING}`
      return saveAudio(ctx, {
        sessionId: p.sessionId,
        title: p.title,
        files: [copy, timingsFile],
        summary: `Recording ready, ${seconds1(length)} s.${times ? `\n${times}` : ''}${warning}`,
      })
    },
  })
