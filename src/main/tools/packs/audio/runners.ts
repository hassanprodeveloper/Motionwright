import { notImplemented } from '../../../harness/not-implemented'
import { defineRunner } from '../../types'
import type { AudioRunnerDeps } from './ports'
import { MusicPayload, RecordingPayload, VoiceoverPayload } from './schemas'

export const VOICEOVER_JOB = 'audio.voiceover'
export const RECORDING_JOB = 'audio.recording'
export const MUSIC_JOB = 'audio.music'
export const VOICE_STEP = 'Voice is being generated'
export const RECORDING_STEP = 'Recording is being timed'
export const MUSIC_STEP = 'Music is being made'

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
    run: async (payload) => {
      void deps
      return notImplemented(`${VOICEOVER_JOB}(${payload.voice})`)
    },
  })

/**
 * Resolves the voice element (`ctx.elements.resolve`), copies it as `recording<source ext>` (no re-encode) with `timings.json`:
 * words from the transcriber when installed; else sentences of `script` spread over the length (precision
 * `sentence`) or length only (`none`), and the summary carries `NO_WHISPER_WARNING`. Length = the element's
 * `seconds` (W7 resolver), never ffprobe.
 */
export const createRecordingRunner = (deps: AudioRunnerDeps) =>
  defineRunner({
    kind: RECORDING_JOB,
    lane: 'audio',
    payload: RecordingPayload,
    run: async (payload) => {
      void deps
      return notImplemented(`${RECORDING_JOB}(${payload.recording.id})`)
    },
  })

/** Generates (seeded) `music.wav`, or copies a library track (`ctx.elements.resolve`) as `music<source ext>`, into a new `audio` output. */
export const createMusicRunner = (deps: AudioRunnerDeps) =>
  defineRunner({
    kind: MUSIC_JOB,
    lane: 'audio',
    payload: MusicPayload,
    run: async (payload) => {
      void deps
      return notImplemented(`${MUSIC_JOB}(${payload.source.kind})`)
    },
  })
