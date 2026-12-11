import { describe, expect, it } from 'vitest'
import type { FakeStep } from '../../engine/fake'
import { buildKit, until } from './e2e-kit'

const html = '<div data-composition-id="main" data-duration="5"></div>'
const run = (name: string, input: unknown): FakeStep => ({
  tool: 'tools_run',
  input: { name, input },
})

const RENDER_TURN: FakeStep[] = [
  { tool: 'tools_load', input: { names: ['video_write', 'video_render_draft'] } },
  run('video_write', {
    name: 'launch-video',
    target: 'youtube-short',
    files: [{ path: 'index.html', content: html }],
  }),
  run('video_render_draft', { name: 'launch-video', title: 'Launch' }),
  { stream: 'Rendering a draft now.' },
]

describe('waited jobs and creative packs end to end', () => {
  it('a waited render finishes and wakes the session with a background result', async () => {
    const kit = await buildKit((_turn, i) => (i === 0 ? RENDER_TURN : [{ stream: 'It is ready.' }]))
    const id = await kit.create('Make a launch video')
    await kit.harness.runner.idle(id)

    const [job] = await kit.harness.queue.list({ sessionId: id })
    expect(job).toMatchObject({ kind: 'video.render', waitedOn: true })
    await until(async () => (await kit.harness.queue.get(job!.id))?.status === 'done')
    await until(async () => kit.fake.turns.length === 2)
    await kit.harness.runner.idle(id)
    await kit.harness.settled()

    expect(kit.fake.turns[1]?.prompt).toContain('<background-result>')
    expect(kit.fake.turns[1]?.prompt).toContain('status="done"')
    expect(kit.fake.turns[1]?.engineSessionId).toBe(kit.fake.turns[0]?.newEngineSessionId)
    const blocks = await kit.blocks(id)
    expect(blocks.map((b) => b.type)).toEqual(expect.arrayContaining(['job', 'note']))
    expect(blocks.find((b) => b.type === 'note')).toMatchObject({
      text: expect.stringContaining('Resumed'),
    })
    const session = await kit.harness.store.get(id)
    expect(session?.state.waitingOn).toEqual([])
    expect(session?.state.loadedTools).toEqual(['video_write', 'video_render_draft'])
  })

  it('the render runs through the injected process host and saves a video output', async () => {
    const kit = await buildKit((_turn, i) => (i === 0 ? RENDER_TURN : [{ stream: 'Done.' }]))
    const id = await kit.create('Make a launch video')
    await kit.harness.runner.idle(id)
    await until(async () => (await kit.harness.outputs.list(id)).length === 1)

    const [out] = await kit.harness.outputs.list(id)
    expect(out).toMatchObject({ kind: 'video', title: 'Launch', destination: 'youtube-short' })
    const render = kit.host.calls.find((c) => c.args.includes('render'))
    expect(render?.args).toEqual(expect.arrayContaining(['--quality', 'draft']))
    await kit.harness.runner.idle(id)
    await kit.harness.settled()
  })

  it('deleting a session cancels its unfinished jobs first', async () => {
    const kit = await buildKit((_turn, i) => (i === 0 ? RENDER_TURN : [{ stream: 'Ok.' }]))
    const id = await kit.create('Make a launch video')
    await kit.harness.runner.idle(id)
    await kit.h['sessions:delete']({ id })
    await kit.harness.queue.idle()

    const jobs = await kit.harness.queue.list({ sessionId: id })
    expect(jobs.every((j) => ['done', 'cancelled'].includes(j.status))).toBe(true)
    expect(await kit.harness.store.get(id)).toBeUndefined()
  })
})
