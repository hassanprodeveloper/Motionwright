import type { TakeFailure } from './takes'

export type NarrationProgress = {
  phase: 'speaking' | 'checking' | 'assembling'
  /** The piece being worked on: `u001`, `u002`, ... */
  lineId: string
  done: number
  total: number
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
