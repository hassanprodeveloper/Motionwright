import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { stepsBelowHeadline, activityLine, stepMillis, toolText } from './activity-view'

const tool = (
  label: string,
  state: 'running' | 'done' = 'running',
  more: Partial<Extract<MessageBlock, { type: 'tool-call' }>> = {},
): Extract<MessageBlock, { type: 'tool-call' }> => ({
  type: 'tool-call',
  id: label,
  toolUseId: label,
  name: 'n',
  label,
  state,
  ...more,
})

describe('toolText', () => {
  it('adds the detail unless the label already says it', () => {
    expect(toolText(tool('Searching the web', 'running', { detail: 'kinetic type' }))).toBe(
      'Searching the web: kinetic type',
    )
    expect(
      toolText(tool('Searching the web for kinetic type', 'running', { detail: 'kinetic type' })),
    ).toBe('Searching the web for kinetic type')
  })
})

describe('toolText (long input)', () => {
  it('leaves an address out and shortens a long line', () => {
    expect(
      toolText(
        tool('Reading a page: nescafe.com', 'running', { detail: 'https://nescafe.com/au/x' }),
      ),
    ).toBe('Reading a page: nescafe.com')
    expect(toolText(tool('x'.repeat(100))).length).toBe(72)
  })
})

describe('activityLine', () => {
  it('says Working before anything arrives', () => {
    expect(activityLine([])).toBe('Working…')
  })
  it('uses the activity the main process reports when no block tells more', () => {
    expect(activityLine([], { kind: 'thinking', queued: 0 })).toBe('Thinking…')
    expect(activityLine([], { kind: 'tool', label: 'Reading a page', queued: 0 })).toBe(
      'Reading a page…',
    )
    expect(
      activityLine([tool('Reading a page')], {
        kind: 'retrying',
        label: 'Retrying (2 of 5)',
        queued: 0,
      }),
    ).toBe('Retrying (2 of 5)…')
  })
  it('reads the newest active step', () => {
    expect(activityLine([{ type: 'thinking', id: 'k', text: '', streaming: true }])).toBe(
      'Thinking…',
    )
    expect(
      activityLine([{ type: 'thinking', id: 'k', text: '' }, tool('Making the voiceover')]),
    ).toBe('Making the voiceover…')
  })
  it('shows render progress with a percentage', () => {
    expect(
      activityLine([
        { type: 'progress', id: 'p', stage: 'draft', state: 'running', fraction: 0.4 },
      ]),
    ).toBe('Rendering draft 40%…')
  })
  it('shows a research search in flight', () => {
    expect(
      activityLine([
        {
          type: 'research',
          id: 'r',
          kind: 'search',
          query: 'logo ideas',
          state: 'searching',
          sources: [],
        },
      ]),
    ).toBe('Searching the web for logo ideas…')
  })
  it('says Writing only while the answer text is streaming', () => {
    const text = (streaming: boolean): MessageBlock => ({
      type: 'text',
      id: 't',
      role: 'agent',
      text: 'Hi',
      streaming,
    })
    expect(activityLine([tool('x', 'done'), text(true)])).toBe('Writing…')
    expect(activityLine([tool('x', 'done'), text(false)])).toBe('Working…')
  })
})

describe('stepMillis', () => {
  it('ticks while running and freezes when done', () => {
    expect(stepMillis(tool('x', 'running', { at: 1000 }), 4000)).toBe(3000)
    expect(stepMillis(tool('x', 'done', { at: 1000, endedAt: 2000 }), 9000)).toBe(1000)
  })
  it('is empty when no start time is known or a finished step has no end', () => {
    expect(stepMillis(tool('x'), 5000)).toBeUndefined()
    expect(stepMillis(tool('x', 'done', { at: 1000 }), 5000)).toBeUndefined()
  })
})

describe('stepsBelowHeadline', () => {
  const think = (streaming: boolean, text = ''): MessageBlock => ({
    type: 'thinking',
    id: 'k',
    text,
    streaming,
  })
  const tool = (id: string, state: 'running' | 'done'): MessageBlock =>
    ({ type: 'tool-call', id, label: 'Read file', state }) as MessageBlock
  it('leaves out the running step the headline already names', () => {
    expect(stepsBelowHeadline([think(true)])).toEqual([])
    expect(stepsBelowHeadline([tool('a', 'done'), tool('b', 'running')]).map((b) => b.id)).toEqual([
      'a',
    ])
  })
  it('keeps a thinking step that has text, and finished steps', () => {
    expect(stepsBelowHeadline([think(true, 'hmm')])).toHaveLength(1)
    expect(stepsBelowHeadline([think(false), tool('a', 'done')])).toHaveLength(2)
  })
})
