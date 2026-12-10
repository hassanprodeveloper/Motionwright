import type { MessageBlock } from '@shared/blocks'
import type { TurnClock } from '@shared/blocks-stream'

type TurnBlock = Extract<MessageBlock, { type: 'turn' }>

const isUser = (b: MessageBlock): boolean => b.type === 'text' && b.role === 'user'

/** What Claude did between two user messages: the steps it took, and everything else it said or drew. */
export type Turn = {
  /** Steps in order: reasoning, tool calls and (when there are any of those) web research. */
  steps: MessageBlock[]
  /** The answer text and the cards, in order. */
  rest: MessageBlock[]
  /** Index in the transcript of the first block of this turn (or where it will go). */
  startIndex: number
  /** The turn Claude is working on right now. */
  isLive: boolean
  /** The saved record of how the turn ended (start, end, outcome); absent for old chats and live turns. */
  summary?: TurnBlock
}

export type TurnRow =
  | { kind: 'user'; block: MessageBlock; index: number }
  | { kind: 'turn'; turn: Turn }
  /** A small centred line between messages (the template's system message). */
  | { kind: 'notice'; block: MessageBlock }

const isAgentStep = (b: MessageBlock): boolean => b.type === 'thinking' || b.type === 'tool-call'

function toTurn(blocks: MessageBlock[], startIndex: number): Turn {
  const folds = blocks.some(isAgentStep)
  const isStep = (b: MessageBlock) => isAgentStep(b) || (folds && b.type === 'research')
  return {
    steps: blocks.filter(isStep),
    rest: blocks.filter((b) => !isStep(b) && b.type !== 'turn'),
    startIndex,
    isLive: false,
    summary: blocks.find((b): b is TurnBlock => b.type === 'turn'),
  }
}

/**
 * Splits the transcript into user messages and assistant turns. A saved `turn` block closes its turn, so
 * a chat with several turns in a row keeps one "Worked for" row each. While Claude works there is always a
 * live turn at the end, even before its first block arrives.
 */
export function turnRows(blocks: readonly MessageBlock[], isWorking: boolean): TurnRow[] {
  const rows: TurnRow[] = []
  let current: MessageBlock[] = []
  let start = 0
  const flush = () => {
    if (current.length > 0) rows.push({ kind: 'turn', turn: toTurn(current, start) })
    current = []
  }
  blocks.forEach((b, i) => {
    if (isUser(b)) {
      flush()
      rows.push({ kind: 'user', block: b, index: i })
      return
    }
    if (b.type === 'version-note') {
      flush()
      rows.push({ kind: 'notice', block: b })
      return
    }
    if (current.length === 0) start = i
    current.push(b)
    if (b.type === 'turn') flush()
  })
  flush()
  if (!isWorking) return rows
  const last = rows[rows.length - 1]
  if (last?.kind === 'turn' && !last.turn.summary) last.turn.isLive = true
  else rows.push({ kind: 'turn', turn: { ...toTurn([], blocks.length), isLive: true } })
  return rows
}

/** Milliseconds a finished turn took, from its saved record; undefined for turns without one. */
export const turnDuration = (turn: Turn): number | undefined =>
  turn.summary ? Math.max(0, turn.summary.endedAt - turn.summary.startedAt) : undefined

/** When the live turn began: the main process's clock, else its first block. */
export const liveStart = (turn: Turn, clock?: TurnClock): number | undefined =>
  clock && clock.endedAt === undefined ? clock.startedAt : turn.steps[0]?.at

/** Seconds as "59s", "1m 12s", "1h 5m". */
export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ${s % 60}s`
  return `${Math.floor(m / 60)}h ${m % 60}m`
}

/** The label of the collapsed row: "Worked for 59s", or "Worked · 3 steps" when no time was saved. */
export function workedLabel(turn: Turn): string {
  const ms = turnDuration(turn)
  const n = turn.steps.length
  if (ms === undefined) return `Worked · ${n} ${n === 1 ? 'step' : 'steps'}`
  const time = formatElapsed(ms)
  if (turn.summary?.state === 'stopped') return `Stopped after ${time}`
  if (turn.summary?.state === 'failed') return `Failed after ${time}`
  return `Worked for ${time}`
}

/** Clock time such as "3:30 PM" for a known epoch time. */
export const clockTime = (at: number): string =>
  new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
