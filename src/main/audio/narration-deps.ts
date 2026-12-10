import type { ScriptLine } from '@shared/audio'
import { planDelivery } from './delivery'
import type { NarrationDeps, NarrationInput } from './narration'
import type { SpeakProgress } from './voice-eta'
import type { AudioDeps } from './tools'
import type { AudioWork } from './work'

/** The lines a voice speaks: the written lines, or the sentences of a plain script (so each gets its own time). */
export const spokenLines = (input: NarrationInput): ScriptLine[] =>
  input.lines ?? planDelivery({ script: input.script }).lines

const seedOf = (id: string): number => Number.parseInt(id.slice(0, 8), 16)

/** A background voiceover job (spec 047): its own cancel signal and progress, finished takes kept in `audio-work/clone`. */
export type VoiceJobLive = { signal: AbortSignal; onSpeak: (p: SpeakProgress) => void }

/** What prepareNarration needs, from the audio tools' dependencies (shared by make_voiceover and the refresh). */
export function narrationDeps(deps: AudioDeps, work: AudioWork, job?: VoiceJobLive): NarrationDeps {
  const { sample } = deps
  // a job outlives the chat turn that queued it, so the turn's signal and live label must not reach it
  const live = job
    ? { signal: job.signal, onProgress: undefined, job: { onSpeak: job.onSpeak } }
    : { signal: deps.signal, onProgress: deps.onProgress }
  return {
    library: deps.library,
    transcriber: deps.transcriber,
    narrationFile: work.path('narration.wav'),
    sample: sample
      ? (sampleId, input) =>
          sample.speak({
            sampleId,
            lines: spokenLines(input),
            workDir: work.path('clone'),
            seed: seedOf(deps.id),
            pace: input.speed,
            ...live,
          })
      : undefined,
    own: sample
      ? ({ reference, name }, input) =>
          sample.speakOwn({
            reference,
            name,
            lines: spokenLines(input),
            workDir: work.path('clone'),
            seed: seedOf(deps.id),
            pace: input.speed,
            ...live,
          })
      : undefined,
  }
}
