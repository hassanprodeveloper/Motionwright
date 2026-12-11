import { createHash } from 'node:crypto'
import { mkdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { planDelivery } from '../live/delivery'
import type { ScriptLine, Sentence } from '../schemas'
import { assemble, sentencesOf } from './assemble'
import type { NarrationProgress, Piece } from './assemble'
import { CloneError } from './port'
import type { CloneVoicePort } from './port'
import { speakResumable } from './resumable'
import { missingFfmpeg, PostError, postProcessLine } from './post'
import type { Run } from './run'
import { chooseTake } from './takes'
import { readWav } from './wav-read'

/** Takes per spoken piece (CPU: each take costs real time). */
export const DEFAULT_TAKES = 2

export type NarrateInput = {
  /** The lines of one part (whole lines, delivery and pause already chosen). */
  lines: ScriptLine[]
  reference: string
  /** Takes and cleaned pieces are written here; finished takes stay after a failure so a retry only speaks the rest. */
  workDir: string
  /** Pace multiplier for the part (the voiceover's `speed`). */
  pace?: number | undefined
  seed: number
  signal?: AbortSignal | undefined
  onProgress?: ((e: NarrationProgress) => void) | undefined
}
export type NarrateDeps = {
  port: CloneVoicePort
  ffmpeg: () => Promise<string | undefined>
  run: Run
}
export type Narration = { file: string; seconds: number; sentences: Sentence[]; degraded: boolean }

const cancelled = (): CloneError => new CloneError('Cancelled', 'Speaking was cancelled.')

/**
 * Speaks lines in a reference voice: several takes per piece, objective checks pick the best, ffmpeg cleans each
 * piece, and the pieces are joined with the planned pauses. Times are measured from the joined audio.
 */
export async function narrate(input: NarrateInput, deps: NarrateDeps): Promise<Narration> {
  const plan = planDelivery({ lines: input.lines })
  const ffmpeg = await deps.ffmpeg()
  if (!ffmpeg) throw missingFfmpeg() // before minutes of speaking are wasted
  const takesDir = join(input.workDir, 'takes')
  const cleanDir = join(input.workDir, 'clean')
  const file = join(input.workDir, 'narration.wav')
  const seen = new Map<string, number>()
  // named by content, not position, so a resumed run reuses exactly the takes that still match
  const unitId = (text: string): string => {
    const n = seen.get(text) ?? 0
    seen.set(text, n + 1)
    const key = `${input.reference}|${String(input.seed)}|${String(n)}|${text}`
    return `k${createHash('sha1').update(key).digest('hex').slice(0, 16)}`
  }
  const units = plan.units.map((u) => ({ ...u, id: unitId(u.text) }))
  const say = (phase: 'checking' | 'assembling', n: number): void =>
    input.onProgress?.({ phase, unit: n + 1, units: units.length, done: n, total: units.length })
  try {
    await Promise.all([takesDir, cleanDir].map((d) => mkdir(d, { recursive: true })))
    const spoken = await speakResumable(deps.port, {
      reference: input.reference,
      lines: units.map((u) => ({ id: u.id, text: u.text })),
      takes: DEFAULT_TAKES,
      seed: input.seed,
      outDir: takesDir,
      keep: true,
      ...(input.signal ? { signal: input.signal } : {}),
      onProgress: (e) =>
        input.onProgress?.({
          phase: 'speaking',
          unit: units.findIndex((u) => u.id === e.lineId) + 1,
          units: units.length,
          take: e.take,
          takes: DEFAULT_TAKES,
          done: e.done,
          total: e.total,
          ...(e.seconds !== undefined ? { seconds: e.seconds } : {}),
          ...(e.reused ? { reused: true } : {}),
        }),
    })
    const pieces: Piece[] = []
    let degraded = false
    for (const [n, unit] of units.entries()) {
      if (input.signal?.aborted) throw cancelled()
      const result = spoken.lines.find((l) => l.id === unit.id)
      if (!result || result.takes.length === 0)
        throw new CloneError('EngineFailed', 'The voice engine returned no audio for a line.')
      say('checking', n)
      const audio = await Promise.all(
        result.takes.map(async (t) => {
          const wav = await readFile(t.file).then(readWav, () => undefined)
          return { samples: wav?.samples ?? new Float32Array(0), rate: wav?.rate ?? 1 }
        }),
      )
      const choice = chooseTake(unit.text, audio)
      const chosen = result.takes[choice.index]
      if (!chosen) throw new CloneError('EngineFailed', 'No take could be chosen.')
      degraded ||= choice.degraded
      say('assembling', n)
      const cleaned = join(cleanDir, `${unit.id}.wav`)
      await postProcessLine({
        ffmpeg,
        run: deps.run,
        input: chosen.file,
        output: cleaned,
        delivery: plan.lines[unit.line]?.delivery,
        pace: input.pace,
      })
      pieces.push({ file: cleaned, line: unit.line, gapAfter: unit.pauseAfter })
    }
    if (input.signal?.aborted) throw cancelled()
    const joined = await assemble(pieces, file)
    await rm(cleanDir, { recursive: true, force: true })
    return {
      file,
      seconds: joined.seconds,
      sentences: sentencesOf(plan.lines, joined.spans),
      degraded,
    }
  } catch (error) {
    await Promise.all([cleanDir, file].map((p) => rm(p, { recursive: true, force: true })))
    if (error instanceof PostError || error instanceof CloneError) throw error
    if (input.signal?.aborted) throw cancelled()
    throw error
  }
}
