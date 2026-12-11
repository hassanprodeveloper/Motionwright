import { describe, expect, it } from 'vitest'
import { ACTIVITY_LIMIT, ActivityRun } from '@shared/assets/activity'
import type { ChatBlock } from '@shared/chat-blocks'
import type { Job } from '@shared/jobs'
import { SID } from '../test-kit'
import { createActivityService, jobRun, mergeRuns, turnRuns } from './derive'

const tool = (
  id: string,
  at: number,
  state: 'done' | 'failed' | 'running' = 'done',
): ChatBlock => ({
  type: 'tool-call',
  id,
  at,
  toolUseId: `u-${id}`,
  name: 'image_render',
  label: 'Rendering the poster',
  state,
  endedAt: at + 500,
})
const turn = (id: string, startedAt: number, state: 'done' | 'failed' | 'stopped'): ChatBlock => ({
  type: 'turn',
  id,
  at: startedAt + 1000,
  startedAt,
  endedAt: startedAt + 1000,
  state,
})
const job = (over: Partial<Job> = {}): Job => ({
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  sessionId: SID,
  lane: 'render',
  kind: 'video.render',
  payload: {},
  label: 'Rendering Launch video',
  step: 'Encoding',
  status: 'running',
  progress: 0.4,
  waitedOn: true,
  createdAt: '2026-12-11T10:00:00.000Z',
  startedAt: '2026-12-11T10:00:01.000Z',
  ...over,
})

describe('AC-37 activity lists turns and jobs across sessions', () => {
  it('a turn run carries its tool calls as steps and its end state', () => {
    const runs = turnRuns({
      id: SID,
      title: 'Channel refresh',
      blocks: [
        tool('a', 100),
        tool('b', 200, 'failed'),
        { type: 'error', id: 'e', message: 'Chrome missing', canRetry: true },
        turn('t1', 50, 'failed'),
      ],
    })
    expect(runs).toHaveLength(1)
    const run = ActivityRun.parse(runs[0])
    expect(run).toMatchObject({
      kind: 'turn',
      status: 'failed',
      sessionTitle: 'Channel refresh',
      error: 'Chrome missing',
    })
    expect(run.steps.map((s) => [s.state, s.ms])).toEqual([
      ['done', 500],
      ['failed', 500],
      ['failed', undefined],
    ])
  })

  it('tool calls after the last turn block are a running turn', () => {
    const runs = turnRuns({
      id: SID,
      title: 'x',
      blocks: [turn('t1', 0, 'done'), tool('a', 3000, 'running')],
    })
    expect(runs.map((r) => r.status).sort()).toEqual(['done', 'running'])
  })

  it('a job run shows lane, step, progress and status', () => {
    expect(jobRun(job(), 'Channel refresh')).toMatchObject({
      id: 'job:bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      kind: 'job',
      lane: 'render',
      status: 'running',
      fraction: 0.4,
      label: 'Rendering Launch video',
      steps: [{ label: 'Encoding' }],
    })
  })

  it('merged runs are newest first and capped', () => {
    const many = Array.from({ length: ACTIVITY_LIMIT + 5 }, (_, i) =>
      jobRun(
        job({
          id: `bbbbbbbb-bbbb-4bbb-8bbb-${String(i).padStart(12, '0')}`,
          startedAt: new Date(i * 1000).toISOString(),
        }),
        'x',
      ),
    )
    const merged = mergeRuns(many)
    expect(merged).toHaveLength(ACTIVITY_LIMIT)
    expect(merged[0]?.startedAt).toBe((ACTIVITY_LIMIT + 4) * 1000)
  })

  it('the service filters by session', async () => {
    const service = createActivityService({
      logs: async (sid) =>
        sid === SID ? [{ id: SID, title: 'A', blocks: [turn('t', 0, 'done')] }] : [],
      jobs: async (f) => (f?.sessionId === SID ? [job()] : []),
    })
    expect((await service.list({ sessionId: SID })).map((r) => r.kind).sort()).toEqual([
      'job',
      'turn',
    ])
  })
})
