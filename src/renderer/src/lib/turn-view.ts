import type { ChatBlock } from '@shared/blocks-stream'
import type { Run } from './chat-state'

const isUser = (b: ChatBlock): boolean => b.type === 'text' && b.role === 'user'

/** What Claude did between two user messages: the steps it took, and everything else it said or drew. */
export type Turn = {
  /** Steps in order: reasoning, tool calls and (when there are any of those) web research. */
  steps: ChatBlock[]
  /** The answer text and the cards, in order. */
  rest: ChatBlock[]
  /** Index in the transcript of the first block of this turn (or where it will go). */
  startIndex: number
  /** The turn Claude is working on right now. */
  isLive: boolean
}

export type TurnRow =
  | { kind: 'user'; block: ChatBlock; index: number }
  | { kind: 'turn'; turn: Turn; run?: Run }

const hasAgentSteps = (blocks: ChatBlock[]): boolean =>
  blocks.some((b) => b.type === 'thinking' || b.type === 'tool')

function toTurn(blocks: ChatBlock[], startIndex: number): Turn {
  const folds = hasAgentSteps(blocks)
  const isStep = (b: ChatBlock) =>
    b.type === 'thinking' || b.type === 'tool' || (folds && b.type === 'research')
  return {
    steps: blocks.filter(isStep),
    rest: blocks.filter((b) => !isStep(b)),
    startIndex,
    isLive: false,
  }
}

/**
 * Splits the transcript into user messages and assistant turns. While Claude works there is always a
 * live turn at the end, even before its first block arrives. Runs seen live this session are matched
 * to the newest turns, counting from the end (history has no stored times).
 */
export function turnRows(blocks: readonly ChatBlock[], isWorking: boolean, runs: Run[] = []) {
  const rows: TurnRow[] = []
  let current: ChatBlock[] = []
  let start = 0
  const flush = () => {
    if (current.length > 0) rows.push({ kind: 'turn', turn: toTurn(current, start) })
    current = []
  }
  blocks.forEach((b, i) => {
    if (isUser(b)) {
      flush()
      rows.push({ kind: 'user', block: b, index: i })
    } else {
      if (current.length === 0) start = i
      current.push(b)
    }
  })
  flush()
  const last = rows[rows.length - 1]
  if (isWorking && (!last || last.kind === 'user'))
    rows.push({ kind: 'turn', turn: { ...toTurn([], blocks.length), isLive: true } })
  else if (isWorking && last?.kind === 'turn') last.turn.isLive = true
  const turns = rows.filter((r): r is Extract<TurnRow, { kind: 'turn' }> => r.kind === 'turn')
  turns.forEach((r, i) => {
    r.run = runs[runs.length - (turns.length - i)]
  })
  return rows
}

/** Milliseconds a finished turn took: the live run when known, else from its steps' own times. */
export function turnDuration(turn: Turn, run?: Run): number | undefined {
  if (run?.end !== undefined) return Math.max(0, run.end - run.start)
  const starts = turn.steps.flatMap((s) =>
    (s.type === 'tool' || s.type === 'thinking') && s.startedAt !== undefined ? [s.startedAt] : [],
  )
  const ends = turn.steps.flatMap((s) =>
    (s.type === 'tool' || s.type === 'thinking') && s.endedAt !== undefined ? [s.endedAt] : [],
  )
  if (starts.length === 0 || ends.length === 0) return undefined
  return Math.max(0, Math.max(...ends) - Math.min(...starts))
}

/** Seconds as "59s", "1m 12s", "1h 5m". */
export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ${s % 60}s`
  return `${Math.floor(m / 60)}h ${m % 60}m`
}

/** The label of the collapsed row: "Worked for 59s", or "Worked · 3 steps" when no time is known. */
export function workedLabel(turn: Turn, run?: Run): string {
  const ms = turnDuration(turn, run)
  if (ms !== undefined) return `Worked for ${formatElapsed(ms)}`
  const n = turn.steps.length
  return `Worked · ${n} ${n === 1 ? 'step' : 'steps'}`
}

/** Clock time such as "3:30 PM" for a known epoch time. */
export const clockTime = (at: number): string =>
  new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
