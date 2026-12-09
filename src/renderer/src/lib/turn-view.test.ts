import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/blocks-stream'
import { formatElapsed, turnDuration, turnRows, workedLabel } from './turn-view'

const user = (id: string): ChatBlock => ({ type: 'text', id, role: 'user', text: id })
const agent = (id: string): ChatBlock => ({ type: 'text', id, role: 'agent', text: id })
const tool = (id: string, startedAt?: number, endedAt?: number): ChatBlock => ({
  type: 'tool',
  id,
  name: 'n',
  state: endedAt ? 'done' : 'running',
  startedAt,
  endedAt,
})
const think = (id: string): ChatBlock => ({ type: 'thinking', id, text: 't', isDone: true })
const research = (id: string): ChatBlock => ({
  type: 'research',
  id,
  kind: 'search',
  query: 'q',
  state: 'done',
  sources: [],
})

describe('turnRows', () => {
  it('splits user messages from turns and folds steps away from the answer', () => {
    const rows = turnRows([user('u'), think('k'), tool('x'), agent('a')], false)
    expect(rows.map((r) => r.kind)).toEqual(['user', 'turn'])
    const turn = rows[1]
    if (turn?.kind !== 'turn') throw new Error('turn expected')
    expect(turn.turn.steps.map((s) => s.id)).toEqual(['k', 'x'])
    expect(turn.turn.rest.map((s) => s.id)).toEqual(['a'])
  })
  it('keeps research as its own row when the turn has no thinking or tools', () => {
    const rows = turnRows([user('u'), research('r'), agent('a')], false)
    const t = rows[1]
    expect(t?.kind === 'turn' && t.turn.steps).toEqual([])
  })
  it('folds research into the steps when the turn has tools', () => {
    const t = turnRows([user('u'), tool('x'), research('r')], false)[1]
    expect(t?.kind === 'turn' && t.turn.steps.map((s) => s.id)).toEqual(['x', 'r'])
  })
  it('adds an empty live turn right after a sent message', () => {
    const rows = turnRows([user('u')], true)
    expect(rows).toHaveLength(2)
    expect(rows[1]?.kind === 'turn' && rows[1].turn.isLive).toBe(true)
  })
  it('marks the last turn live and matches runs from the end', () => {
    const runs = [{ start: 1, end: 2 }, { start: 5 }]
    const rows = turnRows([user('a'), agent('x'), user('b'), tool('y')], true, runs)
    const turns = rows.flatMap((r) => (r.kind === 'turn' ? [r] : []))
    expect(turns[0]?.run).toEqual(runs[0])
    expect(turns[1]?.run).toEqual(runs[1])
    expect(turns[1]?.turn.isLive).toBe(true)
  })
  it('gives history turns no run', () => {
    const rows = turnRows([user('a'), agent('x')], false)
    expect(rows[1]?.kind === 'turn' && rows[1].run).toBeUndefined()
  })
})

describe('duration labels', () => {
  const turn = (steps: ChatBlock[]) => {
    const r = turnRows([user('u'), ...steps], false)[1]
    if (r?.kind !== 'turn') throw new Error('turn expected')
    return r.turn
  }
  it('prefers the live run', () => {
    expect(workedLabel(turn([tool('x')]), { start: 0, end: 59_000 })).toBe('Worked for 59s')
  })
  it('falls back to the span of step times', () => {
    expect(turnDuration(turn([tool('a', 1000, 2000), tool('b', 3000, 71_000)]))).toBe(70_000)
  })
  it('shows the step count when no time is known', () => {
    expect(workedLabel(turn([tool('a'), think('b')]))).toBe('Worked · 2 steps')
    expect(workedLabel(turn([tool('a')]))).toBe('Worked · 1 step')
  })
  it('formats elapsed time', () => {
    expect(formatElapsed(0)).toBe('0s')
    expect(formatElapsed(72_000)).toBe('1m 12s')
    expect(formatElapsed(3_900_000)).toBe('1h 5m')
  })
})
