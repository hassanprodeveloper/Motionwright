import type { Sentence } from '@shared/audio'
import type { CloneTake } from './clone-port'
import type { TakeFailure } from './takes'

export type NarrationProgress = {
  phase: 'speaking' | 'checking' | 'assembling'
  /** The piece being worked on: `u001`, `u002`, ... */
  lineId: string
  /** The piece's place, from 1, and how many pieces there are. */
  unit: number
  units: number
  /** While speaking: the take just finished, and the takes per piece. */
  take?: number
  takes?: number
  done: number
  total: number
  /** While speaking: the length of the take just finished, and whether it came from disk (spec 047). */
  seconds?: number
  reused?: boolean
}

export type PieceReport = {
  id: string
  line: number
  text: string
  /** The take used, from 1. */
  take: number
  seed: number
  degraded: boolean
  reasons: TakeFailure[]
  /** Every take kept on disk so the user can swap one. */
  takes: { file: string; seconds: number; failures: TakeFailure[] }[]
}
export type CloneReport = { pieces: PieceReport[]; degraded: boolean }

/** What one spoken piece reports: the take used and every take with its objective failures. */
export function pieceReport(
  unit: { id: string; line: number; text: string },
  choice: { index: number; degraded: boolean; reasons: TakeFailure[]; failures: TakeFailure[][] },
  takes: CloneTake[],
  chosen: CloneTake,
): PieceReport {
  return {
    id: unit.id,
    line: unit.line,
    text: unit.text,
    take: choice.index + 1,
    seed: chosen.seed,
    degraded: choice.degraded,
    reasons: choice.reasons,
    takes: takes.map((t, i) => ({
      file: t.file,
      seconds: t.seconds,
      failures: choice.failures[i] ?? [],
    })),
  }
}

/** One sentence per script line, from the start of its first piece to the end of its last. */
export const sentencesOf = (
  lines: { text: string }[],
  spans: { line: number; start: number; end: number }[],
): Sentence[] =>
  lines.map((line, i) => {
    const mine = spans.filter((s) => s.line === i)
    return { text: line.text, start: mine[0]?.start ?? 0, end: mine.at(-1)?.end ?? 0 }
  })
