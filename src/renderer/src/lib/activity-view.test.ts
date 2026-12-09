import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/blocks-stream'
import { activityLine, stepElapsed, toolActivity } from './activity-view'

const tool = (name: string, input: unknown, state: 'running' | 'done' = 'running'): ChatBlock => ({
  type: 'tool',
  id: name,
  name,
  input,
  state,
})

describe('toolActivity', () => {
  it('names searches, page reads and other tools', () => {
    expect(toolActivity('web_search', { query: 'kinetic type' })).toBe(
      'Searching the web for kinetic type',
    )
    expect(toolActivity('mcp__app__fetch_page', { url: 'https://www.example.com/a' })).toBe(
      'Reading page example.com',
    )
    expect(toolActivity('mcp__app__make_voiceover', {})).toBe('Calling make_voiceover')
  })
})

describe('activityLine', () => {
  it('says Working before anything arrives', () => {
    expect(activityLine([])).toBe('Working…')
  })
  it('reads the newest active step', () => {
    expect(activityLine([{ type: 'thinking', id: 'k', text: '' }])).toBe('Thinking…')
    expect(
      activityLine([
        { type: 'thinking', id: 'k', text: '', isDone: true },
        tool('make_voiceover', {}),
      ]),
    ).toBe('Calling make_voiceover…')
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
  it('says Writing when the newest block is answer text', () => {
    expect(
      activityLine([tool('x', {}, 'done'), { type: 'text', id: 't', role: 'agent', text: 'Hi' }]),
    ).toBe('Writing…')
  })
})

describe('stepElapsed', () => {
  it('ticks while running and freezes when done', () => {
    const running = { ...tool('x', {}), startedAt: 1000 } as ChatBlock
    expect(stepElapsed(running, 4000)).toBe('3s')
    const done = { ...tool('x', {}, 'done'), startedAt: 1000, endedAt: 2000 } as ChatBlock
    expect(stepElapsed(done, 9000)).toBe('1s')
  })
  it('is empty when no start time is known', () => {
    expect(stepElapsed(tool('x', {}), 5000)).toBeUndefined()
  })
})
