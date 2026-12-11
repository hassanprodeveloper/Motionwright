import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ActivityRun } from '@shared/assets/activity'
import { ActivityLog } from './ActivityLog'
import { activityRow, durationText, sessionOptions } from './activity-view'

const S1 = '11111111-1111-4111-8111-111111111111'
const run = (over: Partial<ActivityRun> = {}): ActivityRun => ({
  id: `${S1}:turn:t1`,
  sessionId: S1,
  sessionTitle: 'Channel refresh',
  kind: 'turn',
  status: 'done',
  label: 'Agent turn',
  startedAt: 0,
  endedAt: 42_000,
  steps: [],
  ...over,
})

describe('AC-47 activity view-model', () => {
  it('durations', () => {
    expect(durationText(run(), 0)).toBe('42s')
    expect(durationText(run({ endedAt: 185_000 }), 0)).toBe('3m 05s')
    expect(durationText(run({ status: 'running', endedAt: undefined }), 3_720_000)).toBe('1h 02m')
    expect(durationText(run({ startedAt: undefined }), 0)).toBeUndefined()
  })

  it('rows: job label as title, tone by status', () => {
    const row = activityRow(
      run({ kind: 'job', label: 'Rendering Launch video', status: 'failed' }),
      0,
    )
    expect(row).toMatchObject({ title: 'Rendering Launch video', status: 'Failed', tone: 'danger' })
    expect(activityRow(run({ status: 'running' }), 0).tone).toBe('progress')
  })

  it('rows: an app action says who did it (spec 056 AC-14) and has no duration', () => {
    const base = { kind: 'action' as const, label: 'Empty the trash', startedAt: 5, endedAt: 5 }
    expect(activityRow(run({ ...base, actor: 'user' }), 0)).toMatchObject({
      title: 'You: Empty the trash',
      duration: undefined,
    })
    expect(activityRow(run({ ...base, actor: 'agent' }), 0).title).toBe('Agent: Empty the trash')
  })

  it('session options: all chats plus sessions with runs', () => {
    expect(sessionOptions([run(), run({ id: 'x' })])).toEqual([
      { value: '', label: 'All chats' },
      { value: S1, label: 'Channel refresh' },
    ])
  })
})

describe('AC-47 the activity log', () => {
  const html = (runs: ActivityRun[]) =>
    renderToStaticMarkup(
      <ActivityLog
        runs={runs}
        onSession={() => undefined}
        onOpenSession={() => undefined}
        now={0}
      />,
    )

  it('lists runs with session and status, or an empty state', () => {
    const out = html([run()])
    expect(out).toContain('Channel refresh')
    expect(out).toContain('Done')
    expect(html([])).toContain('No activity yet')
  })
})
