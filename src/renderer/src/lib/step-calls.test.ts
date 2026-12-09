import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { stepCalls, stepDuration } from './step-calls'

const tool = (over: Partial<Extract<MessageBlock, { type: 'tool-call' }>> = {}): MessageBlock => ({
  type: 'tool-call',
  id: 't1',
  toolUseId: 'u1',
  name: 'search_web',
  label: 'Searching the web',
  state: 'done',
  at: 1000,
  endedAt: 2500,
  ...over,
})

describe('stepDuration', () => {
  it('shows milliseconds under a second and seconds above', () => {
    expect(stepDuration(340)).toBe('340ms')
    expect(stepDuration(1500)).toBe('1s')
    expect(stepDuration(72_000)).toBe('1m 12s')
  })
})

describe('stepCalls', () => {
  it('maps a finished tool call with its detail and result', () => {
    const [c] = stepCalls([tool({ detail: 'logo ideas', result: 'ok, 3 sources' })])
    expect(c).toMatchObject({
      key: 't1',
      name: 'Searching the web',
      target: 'logo ideas',
      status: 'complete',
      duration: '1s',
      detail: 'ok, 3 sources',
    })
  })
  it('leaves out an address detail and a detail the label already says', () => {
    expect(stepCalls([tool({ detail: 'https://x.com/a' })])[0]?.target).toBeUndefined()
    expect(stepCalls([tool({ label: 'Reading logo', detail: 'logo' })])[0]?.target).toBeUndefined()
  })
  it('maps running and failed, the failure carrying its message', () => {
    const running = stepCalls([tool({ state: 'running', endedAt: undefined })])[0]
    expect(running?.status).toBe('running')
    expect(running?.duration).toBeUndefined()
    expect(stepCalls([tool({ state: 'failed', result: 'No network' })])[0]).toMatchObject({
      status: 'error',
      errorMessage: 'No network',
    })
    expect(stepCalls([tool({ state: 'failed' })])[0]?.errorMessage).toBe('Failed')
  })
  it('maps thinking, streaming or done, with the text as detail', () => {
    const think = (streaming: boolean): MessageBlock => ({
      type: 'thinking',
      id: 'k1',
      text: 'Plan the scenes\nPick colours',
      streaming,
      at: 0,
      endedAt: streaming ? undefined : 4000,
    })
    expect(stepCalls([think(true)])[0]).toMatchObject({ name: 'Thinking', status: 'running' })
    expect(stepCalls([think(false)])[0]).toMatchObject({
      name: 'Thought',
      target: 'Pick colours',
      status: 'complete',
      duration: '4s',
      detail: 'Plan the scenes\nPick colours',
    })
  })
  it('maps web research and page reads', () => {
    const search: MessageBlock = {
      type: 'research',
      id: 'r1',
      kind: 'search',
      query: 'kine brand',
      state: 'done',
      sources: [{ title: 'Kine', url: 'https://kine.com/' }],
    }
    expect(stepCalls([search])[0]).toMatchObject({
      name: 'Searched the web',
      target: 'kine brand',
      status: 'complete',
    })
    expect(
      stepCalls([
        { ...search, kind: 'page', url: 'https://kine.com/', state: 'failed', error: 'Timed out' },
      ])[0],
    ).toMatchObject({
      name: 'Read a page',
      target: 'kine.com',
      status: 'error',
      errorMessage: 'Timed out',
    })
  })
  it('skips blocks that are not steps', () => {
    expect(
      stepCalls([{ type: 'text', id: 'x', role: 'agent', text: 'hi' } as MessageBlock]),
    ).toEqual([])
  })
})
