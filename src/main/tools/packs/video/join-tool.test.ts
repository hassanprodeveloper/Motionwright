import { describe, expect, it } from 'vitest'
import { fakeHost } from '../../../verify/testing/fake-host'
import { runTool } from '../../../verify/testing/run-tool'
import { createVideoPack } from '.'
import { withSegments } from './join-fixtures'

describe('video_join tool (spec 054 AC-10)', () => {
  const pack = createVideoPack(fakeHost())
  it('queues a waited-on join on the render lane when every segment is rendered', async () => {
    const { t } = await withSegments(3)
    const o = await runTool(
      pack,
      'video_join',
      { name: 'long', title: 'Long film', segments: 3 },
      t,
    )
    expect(o).toMatchObject({ status: 'queued' })
    expect(t.enqueued[0]).toMatchObject({
      lane: 'render',
      kind: 'video.join',
      waitedOn: true,
      payload: { name: 'long', segments: 3, stage: 'final', target: 'youtube-video' },
    })
  })
  it('names the segment that has no render and queues nothing', async () => {
    const { t } = await withSegments(3, [2])
    const o = await runTool(pack, 'video_join', { name: 'long', title: 'L', segments: 3 }, t)
    expect(o).toMatchObject({ status: 'error', error: expect.stringContaining('Segment 2') })
    expect(t.enqueued).toEqual([])
  })
})
