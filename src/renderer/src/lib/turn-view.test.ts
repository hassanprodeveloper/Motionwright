import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { formatElapsed, liveStart, turnDuration, turnRows, workedLabel } from './turn-view'

const user = (id: string): MessageBlock => ({ type: 'text', id, role: 'user', text: id })
const agent = (id: string): MessageBlock => ({ type: 'text', id, role: 'agent', text: id })
const tool = (id: string, at?: number): MessageBlock => ({
  type: 'tool-call',
  id,
  toolUseId: id,
  name: 'n',
  label: 'N',
  state: 'done',
  at,
})
const think = (id: string): MessageBlock => ({ type: 'thinking', id, text: 't' })
const turnEnd = (
  id: string,
  startedAt: number,
  endedAt: number,
  state: 'done' | 'stopped' | 'failed' = 'done',
): MessageBlock => ({
  type: 'turn',
  id,
  startedAt,
  endedAt,
  state,
})
const research = (id: string): MessageBlock => ({
  type: 'research',
  id,
  kind: 'search',
  query: 'q',
  state: 'done',
  sources: [],
})
const turns = (blocks: MessageBlock[], isWorking = false) =>
  turnRows(blocks, isWorking).flatMap((r) => (r.kind === 'turn' ? [r.turn] : []))

describe('turnRows', () => {
  it('draws a version note as a centred notice row between messages, not inside the turn', () => {
    const note: MessageBlock = { type: 'version-note', id: 'n', text: 'v2 saved' }
    const rows = turnRows([user('u'), agent('a'), note, agent('b')], false)
    expect(rows.map((r) => r.kind)).toEqual(['user', 'turn', 'notice', 'turn'])
  })
  it('splits user messages from turns and folds steps away from the answer', () => {
    const rows = turnRows([user('u'), think('k'), tool('x'), agent('a')], false)
    expect(rows.map((r) => r.kind)).toEqual(['user', 'turn'])
    const [t] = turns([user('u'), think('k'), tool('x'), agent('a')])
    expect(t?.steps.map((s) => s.id)).toEqual(['k', 'x'])
    expect(t?.rest.map((s) => s.id)).toEqual(['a'])
  })
  it('keeps research as its own row when the turn has no thinking or tools', () => {
    expect(turns([user('u'), research('r'), agent('a')])[0]?.steps).toEqual([])
  })
  it('folds research into the steps when the turn has tools', () => {
    expect(turns([user('u'), tool('x'), research('r')])[0]?.steps.map((s) => s.id)).toEqual([
      'x',
      'r',
    ])
  })
  it('adds an empty live turn right after a sent message', () => {
    const t = turns([user('u')], true)
    expect(t).toHaveLength(1)
    expect(t[0]?.isLive).toBe(true)
  })
  it('marks the open last turn live', () => {
    expect(turns([user('a'), agent('x'), user('b'), tool('y')], true).map((t) => t.isLive)).toEqual(
      [false, true],
    )
  })
  it('closes a turn at its saved turn block and starts a live one after it', () => {
    const blocks = [user('u'), tool('x'), agent('a'), turnEnd('e', 0, 5000)]
    const t = turns(blocks, true)
    expect(t.map((x) => x.isLive)).toEqual([false, true])
    expect(t[0]?.rest.map((b) => b.id)).toEqual(['a'])
    expect(turns(blocks)).toHaveLength(1)
  })
  it('gives each turn of a chat without user messages between them its own row', () => {
    const t = turns([
      user('u'),
      tool('x'),
      turnEnd('e1', 0, 1000),
      tool('y'),
      turnEnd('e2', 2000, 5000),
    ])
    expect(t.map((x) => x.steps.map((s) => s.id))).toEqual([['x'], ['y']])
  })
})

describe('duration labels', () => {
  const turn = (blocks: MessageBlock[]) => turns([user('u'), ...blocks])[0]!
  it('reads the saved start and end', () => {
    const t = turn([tool('x'), turnEnd('e', 1000, 60_000)])
    expect(turnDuration(t)).toBe(59_000)
    expect(workedLabel(t)).toBe('Worked for 59s')
  })
  it('says how a stopped or failed turn ended', () => {
    expect(workedLabel(turn([tool('x'), turnEnd('e', 0, 3000, 'stopped')]))).toBe(
      'Stopped after 3s',
    )
    expect(workedLabel(turn([tool('x'), turnEnd('e', 0, 3000, 'failed')]))).toBe('Failed after 3s')
  })
  it('shows the step count when no time was saved (chats from before spec 024)', () => {
    expect(workedLabel(turn([tool('a'), think('b')]))).toBe('Worked · 2 steps')
    expect(workedLabel(turn([tool('a')]))).toBe('Worked · 1 step')
  })
  it('formats elapsed time', () => {
    expect(formatElapsed(0)).toBe('0s')
    expect(formatElapsed(72_000)).toBe('1m 12s')
    expect(formatElapsed(3_900_000)).toBe('1h 5m')
  })
})

describe('liveStart', () => {
  const live = turns([user('u'), tool('x', 700)], true)[0]!
  it('uses the running turn clock, else the first step', () => {
    expect(liveStart(live, { startedAt: 500 })).toBe(500)
    expect(liveStart(live, { startedAt: 100, endedAt: 200 })).toBe(700)
    expect(liveStart(live)).toBe(700)
  })
})
