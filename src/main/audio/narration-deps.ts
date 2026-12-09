import type { NarrationDeps } from './narration'
import type { AudioDeps } from './tools'
import type { AudioWork } from './work'

const seedOf = (id: string): number => Number.parseInt(id.slice(0, 8), 16)

/** What prepareNarration needs, from the audio tools' dependencies (shared by make_voiceover and the refresh). */
export function narrationDeps(deps: AudioDeps, work: AudioWork): NarrationDeps {
  const { sample } = deps
  return {
    library: deps.library,
    transcriber: deps.transcriber,
    narrationFile: work.path('narration.wav'),
    sample: sample
      ? (sampleId, input) =>
          sample.speak({
            sampleId,
            lines: input.lines ?? [{ text: input.script ?? '' }],
            workDir: work.path('clone'),
            seed: seedOf(deps.id),
            pace: input.speed,
            signal: deps.signal,
            onProgress: deps.onProgress,
          })
      : undefined,
    own: sample
      ? ({ reference, name }, input) =>
          sample.speakOwn({
            reference,
            name,
            lines: input.lines ?? [{ text: input.script ?? '' }],
            workDir: work.path('clone'),
            seed: seedOf(deps.id),
            pace: input.speed,
            signal: deps.signal,
            onProgress: deps.onProgress,
          })
      : undefined,
  }
}
