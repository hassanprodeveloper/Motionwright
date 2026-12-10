import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineRunner } from '../../types'
import { alignScript, anchorToSentences, wordsFromSentences } from './align'
import { saveAudio, scratchDir, seconds1 } from './audio-output'
import type { AudioRunnerDeps } from './ports'
import { TIMINGS_FILE, VOICEOVER_FILE, VoiceoverPayload } from './schemas'
import type { VoiceoverTimings } from './schemas'

export const VOICEOVER_JOB = 'audio.voiceover'
export const RECORDING_JOB = 'audio.recording'
export const MUSIC_JOB = 'audio.music'
export const VOICE_STEP = 'Voice is being generated'
export const RECORDING_STEP = 'Recording is being timed'
export const MUSIC_STEP = 'Music is being made'

export { createMusicRunner } from './music-runner'
export { createRecordingRunner } from './recording-runner'

const NO_VOICE = 'The voice module is not installed. Install it on the Setup page, then try again.'

/**
 * Speaks the lines with a preset voice, measures sentence and word times (transcriber when installed, else
 * sentence times, precision `sentence`), then creates an `audio` output whose v1 holds `voiceover.wav` and
 * `timings.json`. Summary: spoken length and one `start-end s: sentence` line each, for pacing scenes.
 */
export const createVoiceoverRunner = (deps: AudioRunnerDeps) =>
  defineRunner({
    kind: VOICEOVER_JOB,
    lane: 'audio',
    payload: VoiceoverPayload,
    run: async (p, ctx) => {
      const voice = await deps.voice()
      if (!voice) throw new Error(NO_VOICE)
      ctx.report({ step: VOICE_STEP })
      const dir = await scratchDir(ctx)
      const text = p.lines ? p.lines.map((l) => l.text).join(' ') : (p.script ?? '')
      const spoken = await voice.speak({
        text,
        ...(p.lines ? { lines: p.lines } : {}),
        voiceId: p.voice,
        speed: p.speed,
        outFile: join(dir, VOICEOVER_FILE),
      })
      const heard = await (await deps.transcriber())?.transcribe(spoken.file)
      const timings: VoiceoverTimings = {
        seconds: spoken.seconds,
        sentences: spoken.sentences,
        words: heard
          ? alignScript(anchorToSentences(heard, spoken.sentences), text)
          : wordsFromSentences(spoken.sentences),
        precision: heard ? 'word' : 'sentence',
      }
      const timingsFile = join(dir, TIMINGS_FILE)
      await writeFile(timingsFile, JSON.stringify(timings), 'utf8')
      const times = spoken.sentences
        .map((s) => `${seconds1(s.start)}-${seconds1(s.end)} s: ${s.text}`)
        .join('\n')
      return saveAudio(ctx, {
        sessionId: p.sessionId,
        title: p.title,
        files: [spoken.file, timingsFile],
        summary: `Voiceover ready, ${seconds1(spoken.seconds)} s spoken.\n${times}`,
      })
    },
  })
