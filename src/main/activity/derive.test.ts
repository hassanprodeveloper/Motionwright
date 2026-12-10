import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { ACTIVITY_LIMIT } from '@shared/activity'
import { deriveRuns, newestFirst } from './derive'

const G = { id: '11111111-1111-4111-8111-111111111111', title: 'Launch' }

const progress = (
  id: string,
  at: number | undefined,
  state: 'running' | 'done' | 'failed' | 'cancelled',
  extra: Record<string, unknown> = {},
) => ({ type: 'progress', id, at, stage: 'draft', state, ...extra }) as MessageBlock
const tool = (id: string, at: number, endedAt: number, state: 'done' | 'failed' = 'done') =>
  ({
    type: 'tool-call',
    id,
    at,
    endedAt,
    toolUseId: id,
    name: 'write_files',
    label: 'Writing files',
    state,
  }) as MessageBlock

describe('deriveRuns: renders', () => {
  it('ends a finished render at its result and lists the steps between', () => {
    const blocks = [
      progress('p1', 1000, 'done'),
      tool('t1', 1100, 1600),
      {
        type: 'result',
        id: 'r1',
        at: 5000,
        stage: 'draft',
        versionId: 'v1',
        file: 'a.mp4',
        width: 1,
        height: 1,
      },
    ] as MessageBlock[]
    const [run] = deriveRuns(G, blocks)
    expect(run).toMatchObject({
      id: `${G.id}:p1`,
      kind: 'render',
      stage: 'draft',
      status: 'done',
      startedAt: 1000,
      endedAt: 5000,
      generationTitle: 'Launch',
      isLatestRender: true,
    })
    expect(run?.steps.map((s) => s.label)).toEqual(['Writing files', 'Saved version v1'])
    expect(run?.steps[0]?.ms).toBe(500)
  })

  it('carries the error text of a failed render and ends it at the error', () => {
    const blocks = [
      progress('p1', 1000, 'failed'),
      { type: 'error', id: 'e1', at: 2500, message: 'ffmpeg exited 1', canRetry: true },
    ] as MessageBlock[]
    const [run] = deriveRuns(G, blocks)
    expect(run).toMatchObject({ status: 'failed', error: 'ffmpeg exited 1', endedAt: 2500 })
  })

  it('leaves an active render open and marks only the newest render as latest', () => {
    const runs = deriveRuns(G, [
      progress('p1', 1000, 'cancelled'),
      progress('p2', 3000, 'running', { fraction: 0.4, label: 'Rendering frames' }),
    ])
    const [a, b] = runs
    expect(a).toMatchObject({ status: 'cancelled', isLatestRender: false })
    expect(b).toMatchObject({ status: 'running', fraction: 0.4, isLatestRender: true })
    expect(b?.endedAt).toBeUndefined()
  })

  it('tolerates chats saved before timestamps existed', () => {
    const [run] = deriveRuns(G, [progress('p1', undefined, 'done')])
    expect(run?.startedAt).toBeUndefined()
  })
})

describe('deriveRuns: agent turns', () => {
  it('makes one run per finished turn with the tools used inside it', () => {
    const blocks = [
      tool('t1', 1100, 1200),
      tool('t2', 9000, 9100),
      { type: 'turn', id: 'u1', at: 2000, startedAt: 1000, endedAt: 2000, state: 'stopped' },
    ] as MessageBlock[]
    const [run] = deriveRuns(G, blocks)
    expect(run).toMatchObject({
      kind: 'agent',
      status: 'cancelled',
      startedAt: 1000,
      endedAt: 2000,
    })
    expect(run?.steps).toHaveLength(1)
  })

  it('maps failed turns to failed', () => {
    const [run] = deriveRuns(G, [
      { type: 'turn', id: 'u1', startedAt: 1, endedAt: 2, state: 'failed' } as MessageBlock,
    ])
    expect(run?.status).toBe('failed')
  })
})

describe('newestFirst', () => {
  it('sorts by start time, undated last, and caps the list', () => {
    const mk = (n: number | undefined) =>
      ({ id: String(n), startedAt: n }) as unknown as Parameters<typeof newestFirst>[0][number]
    expect(newestFirst([mk(1), mk(undefined), mk(3)]).map((r) => r.id)).toEqual([
      '3',
      '1',
      'undefined',
    ])
    expect(newestFirst(Array.from({ length: ACTIVITY_LIMIT + 5 }, (_, i) => mk(i)))).toHaveLength(
      ACTIVITY_LIMIT,
    )
  })
})

describe('deriveRuns: voiceover (spec 047)', () => {
  it('makes one voiceover run with lines done as progress and the failure as its error', () => {
    const runs = deriveRuns(G, [
      {
        type: 'voiceover',
        id: 'v1',
        at: 5000,
        startedAt: 5100,
        endedAt: 9100,
        state: 'failed',
        done: 7,
        total: 22,
        note: 'Could not speak: boom',
      } as MessageBlock,
    ])
    expect(runs).toHaveLength(1)
    expect(runs[0]).toMatchObject({
      kind: 'voiceover',
      status: 'failed',
      label: 'Voiceover 7 of 22 lines',
      startedAt: 5100,
      endedAt: 9100,
      error: 'Could not speak: boom',
    })
    expect(runs[0]?.fraction).toBeCloseTo(7 / 22)
  })
})
