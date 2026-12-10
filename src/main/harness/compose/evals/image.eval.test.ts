import { describe, expect, it } from 'vitest'
import type { FakeStep } from '../../../engine/fake'
import { PAGE, buildKit, find, finishJobs, load, run } from './eval-kit'

const TURN: FakeStep[] = [
  find('youtube thumbnail'),
  load('image_write', 'image_export'),
  run('image_write', {
    name: 'thumb',
    target: 'youtube-thumbnail',
    files: [{ path: 'index.html', content: PAGE }],
  }),
  run('image_export', { name: 'thumb', title: 'Thumbnail' }),
  { stream: 'Exporting.' },
]

describe('eval: image design (spec 046)', () => {
  it('thumbnail: find, load, write, export job, auto-resume, PNG output in one session', async () => {
    const kit = await buildKit((_t, i) =>
      i === 0 ? TURN : [{ stream: 'Your thumbnail is ready.' }],
    )
    const id = await kit.create('Make me a YouTube thumbnail')
    await finishJobs(kit, id, 2)

    const calls = (await kit.blocks(id)).filter((b) => b.type === 'tool-call')
    expect(calls.map((c) => c.name)).toEqual(
      expect.arrayContaining(['tools_find', 'tools_load', 'tools_run']),
    )
    expect(calls.every((c) => c.state === 'done')).toBe(true)
    const [job] = await kit.harness.queue.list({ sessionId: id })
    expect(job).toMatchObject({ kind: 'image.export', status: 'done', waitedOn: true })
    const outputs = await kit.harness.outputs.list(id)
    expect(outputs).toHaveLength(1)
    expect(outputs[0]).toMatchObject({ kind: 'image', title: 'Thumbnail' })
    expect(outputs[0]?.versions[0]?.files[0]).toMatch(/\.png$/)
    expect(kit.fake.turns[1]?.prompt).toContain('<background-result>')
    expect(kit.fake.turns[1]?.engineSessionId).toBe(kit.fake.turns[0]?.newEngineSessionId)
    expect(kit.host.calls.some((c) => c.args.some((a) => a.startsWith('--screenshot=')))).toBe(true)
  })
})
