import { createHash } from 'node:crypto'
import { mkdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import type { ScriptLine, Sentence } from '@shared/audio'
import { assemble, CLAUSE_GAP, gapAfterLine } from './clone-assemble'
import type { Piece } from './clone-assemble'
import { pieceReport, sentencesOf } from './clone-report'
import type { CloneReport, NarrationProgress, PieceReport } from './clone-report'
import { CloneError } from './clone-port'
import type { CloneRequest, CloneResult, CloneVoicePort } from './clone-port'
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
  /** Pace multiplier for the whole narration (default 1); refresh uses it to keep the old length. */
  pace?: number
  seed: number
  /**
   * Keep every finished take (also after a failure or a cancel) and reuse the ones already on disk, so a repeated run
   * or a retry only speaks what is missing (spec 047). Takes are then named by their content, not their position.
   */
  resumable?: boolean
  signal?: AbortSignal
  onProgress?: (event: NarrationProgress) => void
}

export type CloneNarrationDeps = {
  port: CloneVoicePort
  ffmpeg: () => Promise<string | undefined>
  run: Run
}

/** A narration (file, length, sentence times), plus a report of which take was used. */
export type CloneNarration = {
  file: string
  seconds: number
  sentences: Sentence[]
  report: CloneReport
}

/** Failed runs in a row, without a single new take, before a resumable narration gives up (spec 047). */
const MAX_STALLED_RUNS = 3

const cancelled = (): CloneError => new CloneError('Cancelled', 'Speaking was cancelled.')

/**
 * One engine run, or, when resumable, up to three runs without progress (spec 047): the engine keeps finished takes,
 * so a retry only makes the missing ones. A cancel or a missing engine is never retried.
 */
async function speakResumable(
  port: CloneVoicePort,
  request: CloneRequest,
  resumable: boolean,
): Promise<CloneResult> {
  let stalled = 0
  for (;;) {
    let progressed = false
    try {
      return await port.speak({
        ...request,
        onProgress: (e) => {
          if (!e.reused) progressed = true
          request.onProgress?.(e)
        },
      })
    } catch (error) {
      const retry = resumable && error instanceof CloneError && error.code === 'EngineFailed'
      stalled = progressed ? 1 : stalled + 1
      if (!retry || request.signal?.aborted || stalled >= MAX_STALLED_RUNS) throw error
    }
  }
}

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
    await Promise.all([takesDir, cleanDir].map((d) => mkdir(d, { recursive: true })))
    const seen = new Map<string, number>()
    const unitId = (text: string, i: number): string => {
      if (!input.resumable) return `u${String(i + 1).padStart(3, '0')}`
      const n = seen.get(text) ?? 0
      seen.set(text, n + 1)
      const key = `${input.voice.reference}|${String(input.seed)}|${String(n)}|${text}`
      return `k${createHash('sha1').update(key).digest('hex').slice(0, 16)}`
    }
    const units = plan.units.map((u, i) => ({ ...u, id: unitId(u.text, i) }))
    const say = (phase: 'checking' | 'assembling', n: number, lineId: string): void =>
      input.onProgress?.({
        phase,
        lineId,
        unit: n + 1,
        units: units.length,
        done: n,
        total: units.length,
      })
    const request: CloneRequest = {
      reference: input.voice.reference,
      lines: units.map((u) => ({ id: u.id, text: u.text })),
      takes: input.takes ?? DEFAULT_TAKES,
      seed: input.seed,
      outDir: takesDir,
      ...(input.resumable ? { keep: true } : {}),
      ...(input.signal ? { signal: input.signal } : {}),
      onProgress: (e) =>
        input.onProgress?.({
          phase: 'speaking',
          lineId: e.lineId,
          unit: units.findIndex((u) => u.id === e.lineId) + 1,
          units: units.length,
          take: e.take,
          takes: input.takes ?? DEFAULT_TAKES,
          done: e.done,
          total: e.total,
          ...(e.seconds !== undefined ? { seconds: e.seconds } : {}),
          ...(e.reused ? { reused: true } : {}),
        }),
    }
    const spoken = await speakResumable(deps.port, request, input.resumable === true)
    const pieces: Piece[] = []
    const reports: PieceReport[] = []
    for (const [n, unit] of units.entries()) {
      check()
      const result = spoken.lines.find((l) => l.id === unit.id)
      if (!result || result.takes.length === 0)
        throw new CloneError('EngineFailed', 'The voice engine returned no audio for a line.')
      say('checking', n, unit.id)
      const audio = await Promise.all(
        result.takes.map(async (t) => {
          const wav = await readFile(t.file).then(readWav, () => undefined)
          return { samples: wav?.samples ?? new Float32Array(0), rate: wav?.rate ?? 1 }
        }),
      )
      const choice = chooseTake(unit.text, audio)
      const chosen = result.takes[choice.index]
      if (!chosen) throw new CloneError('EngineFailed', 'No take could be chosen.')
      say('assembling', n, unit.id)
      const cleaned = join(cleanDir, `${unit.id}.wav`)
      await postProcessLine({
        ffmpeg,
        run: deps.run,
        input: chosen.file,
        output: cleaned,
        delivery: plan.lines[unit.line]?.delivery,
        pace: input.pace,
      })
      const next = units[n + 1]
      const gapAfter = !next
        ? 0
        : next.line !== unit.line
          ? gapAfterLine(plan.lines[unit.line] ?? { text: '' })
          : CLAUSE_GAP
      pieces.push({ file: cleaned, line: unit.line, gapAfter })
      reports.push(pieceReport(unit, choice, result.takes, chosen))
    }
    check()
    const joined = await assemble(pieces, file)
    const sentences = sentencesOf(plan.lines, joined.spans)
    await rm(cleanDir, { recursive: true, force: true })
    return {
      file,
      seconds: joined.seconds,
      sentences,
      report: { pieces: reports, degraded: reports.some((r) => r.degraded) },
    }
  } catch (error) {
    // a resumable run keeps its takes so the next call continues where this one stopped
    await Promise.all(
      [...(input.resumable ? [] : [takesDir]), cleanDir, file].map((p) =>
        rm(p, { recursive: true, force: true }),
      ),
    )
    if (error instanceof PostError || error instanceof CloneError) throw error
    if (input.signal?.aborted) throw cancelled()
    throw error
  }
}
