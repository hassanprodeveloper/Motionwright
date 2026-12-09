import { describe, expect, it } from 'vitest'
import type { ActivityRun } from '@shared/activity'
import {
  fixPrompt,
  filterRuns,
  runActions,
  runCounts,
  runDot,
  runDuration,
  runTitle,
} from './runs-view'

const run = (over: Partial<ActivityRun> = {}): ActivityRun => ({
  id: 'g:p',
  generationId: '11111111-1111-4111-8111-111111111111',
  generationTitle: 'Launch',
  kind: 'render',
  stage: 'draft',
  status: 'done',
  isLatestRender: true,
  steps: [],
  ...over,
})

describe('runTitle', () => {
  it('names the stage, exports and agent work', () => {
    expect(runTitle(run())).toBe('Draft render')
    expect(runTitle(run({ stage: 'final' }))).toBe('Final render')
    expect(runTitle(run({ media: 'pdf' }))).toBe('Export')
    expect(runTitle(run({ kind: 'agent', stage: undefined }))).toBe('Agent work')
  })
})

describe('runDuration', () => {
  it('formats finished, running and unknown durations', () => {
    expect(runDuration(run({ startedAt: 0, endedAt: 12_000 }), 0)).toBe('12 s')
    expect(runDuration(run({ startedAt: 0, endedAt: 64_000 }), 0)).toBe('1 min 4 s')
    expect(runDuration(run({ status: 'running', startedAt: 1000 }), 6000)).toBe('5 s')
    expect(runDuration(run({ startedAt: undefined }), 0)).toBe('Unknown')
    expect(runDuration(run({ startedAt: 5, endedAt: undefined }), 0)).toBe('Unknown')
  })
})

describe('filterRuns', () => {
  const all = [
    run({ id: 'a', status: 'running' }),
    run({ id: 'b', status: 'failed' }),
    run({ id: 'c', status: 'interrupted' }),
    run({ id: 'd', kind: 'agent', status: 'done' }),
  ]
  it('filters by status group and kind', () => {
    expect(filterRuns(all, 'all', 'all')).toHaveLength(4)
    expect(filterRuns(all, 'active', 'all').map((r) => r.id)).toEqual(['a'])
    expect(filterRuns(all, 'failed', 'all').map((r) => r.id)).toEqual(['b', 'c'])
    expect(filterRuns(all, 'done', 'agent').map((r) => r.id)).toEqual(['d'])
    expect(filterRuns(all, 'all', 'render')).toHaveLength(3)
  })
})

describe('runCounts', () => {
  it('counts active and failed runs', () => {
    expect(runCounts([run({ status: 'running' }), run({ status: 'failed' }), run()])).toEqual({
      active: 1,
      failed: 1,
    })
  })
})

describe('runDot', () => {
  it('pulses while running and is red when failed', () => {
    expect(runDot('running')).toEqual({ variant: 'accent', isPulsing: true })
    expect(runDot('failed').variant).toBe('error')
    expect(runDot('done').variant).toBe('success')
  })
})

describe('runActions', () => {
  it('cancels active renders and retries only the newest stopped render', () => {
    expect(runActions(run({ status: 'running' }))).toMatchObject({ cancel: true, retry: false })
    expect(runActions(run({ status: 'failed', error: 'x' }))).toMatchObject({
      retry: true,
      fix: true,
      cancel: false,
    })
    expect(runActions(run({ status: 'cancelled', isLatestRender: false }))).toMatchObject({
      retry: false,
    })
  })
  it('offers nothing but Open for agent work and finished renders', () => {
    expect(runActions(run({ kind: 'agent', status: 'failed' }))).toEqual({
      cancel: false,
      retry: false,
      fix: false,
    })
    expect(runActions(run())).toEqual({ cancel: false, retry: false, fix: false })
  })
})

describe('fixPrompt', () => {
  it('hands the error to the agent', () => {
    expect(fixPrompt(run({ status: 'failed', error: 'ffmpeg exited 1' }))).toContain(
      'ffmpeg exited 1',
    )
  })
})
