import { mkdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import type { ScriptLine, Sentence } from '@shared/audio'
import { assemble, CLAUSE_GAP, gapAfterLine } from './clone-assemble'
import type { Piece } from './clone-assemble'
import type { CloneReport, NarrationProgress, PieceReport } from './clone-report'
import { CloneError } from './clone-port'
import type { CloneVoicePort } from './clone-port'
import { planDelivery } from './delivery'
import type { Run } from './mix'
import { missingFfmpeg, PostError, postProcessLine } from './post'
import { chooseTake } from './takes'
import { readWav } from './wav'

export type { CloneReport, NarrationProgress, PieceReport } from './clone-report'

/** Takes per spoken piece when the caller does not say (CPU: each take costs real time). */
export const DEFAULT_TAKES = 2

export type CloneNarrationInput = {
  lines: ScriptLine[]
  voice: { reference: string }
  /** Takes, cleaned lines and the narration are written here. */
  workDir: string
  takes?: number
  seed: number
  signal?: AbortSignal
  onProgress?: (event: NarrationProgress) => void
}

export type CloneNarrationDeps = {
  port: CloneVoicePort
  ffmpeg: () => Promise<string | undefined>
  run: Run
}

/** The same shape the preset voice returns, plus a report of which take was used. */
export type CloneNarration = {
  file: string
  seconds: number
  sentences: Sentence[]
  report: CloneReport
}

const cancelled = (): CloneError => new CloneError('Cancelled', 'Speaking was cancelled.')

/** Speaks script lines in a cloned voice: several takes, objective checks, ffmpeg clean-up, deliberate gaps. */
export async function speakCloned(
  input: CloneNarrationInput,
  deps: CloneNarrationDeps,
): Promise<CloneNarration> {
  const plan = planDelivery({ lines: input.lines })
  const ffmpeg = await deps.ffmpeg()
  if (!ffmpeg) throw missingFfmpeg() // before minutes of speaking are wasted
  const takesDir = join(input.workDir, 'takes')
  const cleanDir = join(input.workDir, 'clean')
  const file = join(input.workDir, 'narration.wav')
  const check = (): void => {
    if (input.signal?.aborted) throw cancelled()
  }
  try {
    await mkdir(takesDir, { recursive: true })
    await mkdir(cleanDir, { recursive: true })
    const units = plan.units.map((u, i) => ({ ...u, id: `u${String(i + 1).padStart(3, '0')}` }))
    const spoken = await deps.port.speak({
      reference: input.voice.reference,
      lines: units.map((u) => ({ id: u.id, text: u.text })),
      takes: input.takes ?? DEFAULT_TAKES,
      seed: input.seed,
      outDir: takesDir,
      ...(input.signal ? { signal: input.signal } : {}),
      onProgress: (e) =>
        input.onProgress?.({ phase: 'speaking', lineId: e.lineId, done: e.done, total: e.total }),
    })
    const pieces: Piece[] = []
    const reports: PieceReport[] = []
    for (const [n, unit] of units.entries()) {
      check()
      const result = spoken.lines.find((l) => l.id === unit.id)
      if (!result || result.takes.length === 0)
        throw new CloneError('EngineFailed', 'The voice engine returned no audio for a line.')
      input.onProgress?.({ phase: 'checking', lineId: unit.id, done: n, total: units.length })
      const audio = await Promise.all(
        result.takes.map(async (t) => {
          const wav = await readFile(t.file).then(readWav, () => undefined)
          return { samples: wav?.samples ?? new Float32Array(0), rate: wav?.rate ?? 1 }
        }),
      )
      const choice = chooseTake(unit.text, audio)
      const chosen = result.takes[choice.index]
      if (!chosen) throw new CloneError('EngineFailed', 'No take could be chosen.')
      input.onProgress?.({ phase: 'assembling', lineId: unit.id, done: n, total: units.length })
      const cleaned = join(cleanDir, `${unit.id}.wav`)
      await postProcessLine({
        ffmpeg,
        run: deps.run,
        input: chosen.file,
        output: cleaned,
        delivery: plan.lines[unit.line]?.delivery,
      })
      const lastOfLine = units[n + 1]?.line !== unit.line
      const last = n === units.length - 1
      const gapAfter = last
        ? 0
        : lastOfLine
          ? gapAfterLine(plan.lines[unit.line] ?? { text: '' })
          : CLAUSE_GAP
      pieces.push({ file: cleaned, line: unit.line, gapAfter })
      reports.push({
        id: unit.id,
        line: unit.line,
        text: unit.text,
        take: choice.index + 1,
        seed: chosen.seed,
        degraded: choice.degraded,
        reasons: choice.reasons,
        takes: result.takes.map((t, i) => ({
          file: t.file,
          seconds: t.seconds,
          failures: choice.failures[i] ?? [],
        })),
      })
    }
    check()
    const joined = await assemble(pieces, file)
    const sentences = plan.lines.map((line, i): Sentence => {
      const mine = joined.spans.filter((s) => s.line === i)
      return { text: line.text, start: mine[0]?.start ?? 0, end: mine.at(-1)?.end ?? 0 }
    })
    await rm(cleanDir, { recursive: true, force: true })
    return {
      file,
      seconds: joined.seconds,
      sentences,
      report: { pieces: reports, degraded: reports.some((r) => r.degraded) },
    }
  } catch (error) {
    await Promise.all(
      [takesDir, cleanDir, file].map((p) => rm(p, { recursive: true, force: true })),
    )
    if (error instanceof PostError || error instanceof CloneError) throw error
    if (input.signal?.aborted) throw cancelled()
    throw error
  }
}
