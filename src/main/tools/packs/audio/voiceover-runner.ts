import { copyFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { JobPaused } from '../../job-paused'
import { defineRunner } from '../../types'
import { wordsFromSentences } from './align'
import { saveAudio, seconds1 } from './audio-output'
import { splitIntoChunks } from './chunks'
import { planDelivery } from './live/delivery'
import { checkpointDir, speakPart } from './parts'
import { partReporter } from './part-reporter'
import type { AudioRunnerDeps } from './ports'
import { TIMINGS_FILE, VOICEOVER_FILE, VoiceoverPayload } from './schemas'
import type { VoiceoverTimings } from './schemas'
import { joinWavs, shiftSentences, shiftWords } from './stitch'

const VOICEOVER_JOB = 'audio.voiceover'
const VOICE_STEP = 'Voice is being generated'
const NO_VOICE = 'The voice engine is not installed. Install it on the Setup page, then try again.'

/**
 * Speaks the lines in parts of whole sentences (spec 054), each part a sidecar call that is saved in the
 * scratch folder (keyed by text + voice + speed, so a retry skips finished parts), then joins the parts into
 * `voiceover.wav` with the pauses kept and sentence/word times shifted to the joined file. Words come from the
 * transcriber when installed (precision `word`), else from sentence times. Creates an `audio` output whose v1
 * holds `voiceover.wav` and `timings.json`. Summary: spoken length and one `start-end s: sentence` line each.
 */
export const createVoiceoverRunner = (deps: AudioRunnerDeps) =>
  defineRunner({
    kind: VOICEOVER_JOB,
    lane: 'audio',
    resumable: true,
    payload: VoiceoverPayload,
    run: async (p, ctx) => {
      const voice = await deps.voice()
      if (!voice) throw new Error(NO_VOICE)
      ctx.report({ step: VOICE_STEP })
      const key = (await voice.fingerprint?.(p.voice)) ?? p.voice
      const text = p.lines ? p.lines.map((l) => l.text).join(' ') : (p.script ?? '')
      const dir = await checkpointDir(ctx, { text, voice: p.voice, speed: p.speed, key })
      const plan = planDelivery({ script: p.script, lines: p.lines }, p.speed)
      const chunks = splitIntoChunks(plan.lines, p.speed)
      const transcriber = await deps.transcriber()
      const parts = []
      const reporter = partReporter(ctx.report, chunks)
      for (const chunk of chunks) {
        ctx.signal.throwIfAborted()
        if (ctx.pauseRequested?.()) throw new JobPaused() // finished parts stay in `dir` (spec 054 AC-21)
        const n = chunk.index + 1
        ctx.report({
          step: `Part ${String(n)} of ${String(chunks.length)}`,
          progress: (n - 1) / chunks.length,
        })
        const job = {
          chunk,
          total: chunks.length,
          dir,
          voiceId: p.voice,
          voiceKey: key,
          onSpeak: reporter(chunk.index),
          speed: p.speed,
          voice,
          transcriber,
        }
        parts.push(await speakPart({ ...job, signal: ctx.signal }))
        ctx.report({ progress: n / chunks.length })
      }
      const file = join(dir, VOICEOVER_FILE)
      const only = parts.length === 1 ? parts[0] : undefined
      const joined = only
        ? (await copyFile(only.file, file), { starts: [0], seconds: only.seconds })
        : await joinWavs(
            parts.map((x) => x.file),
            parts.map((x) => x.gap),
            file,
          )
      const at = (i: number) => joined.starts[i] ?? 0
      const sentences = parts.flatMap((x, i) => shiftSentences(x.sentences, at(i)))
      const heard = transcriber && parts.every((x) => x.words)
      const timings: VoiceoverTimings = {
        seconds: joined.seconds,
        sentences,
        words: heard
          ? parts.flatMap((x, i) => shiftWords(x.words ?? [], at(i)))
          : wordsFromSentences(sentences),
        precision: heard ? 'word' : 'sentence',
      }
      const timingsFile = join(dir, TIMINGS_FILE)
      await writeFile(timingsFile, JSON.stringify(timings), 'utf8')
      const times = sentences
        .map((s) => `${seconds1(s.start)}-${seconds1(s.end)} s: ${s.text}`)
        .join('\n')
      return saveAudio(ctx, {
        sessionId: p.sessionId,
        title: p.title,
        files: [file, timingsFile],
        summary: `Voiceover ready, ${seconds1(joined.seconds)} s spoken.\n${times}`,
      })
    },
  })
