import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { fakeContext, fakePack, fakeSession, fakeTool } from '../catalog/fakes'
import { discoveryFixture } from './fixture'

const echo = fakePack('logo', [
  fakeTool('logo_create', 'logo', {
    input: z.object({ name: z.string().min(1), concepts: z.number().int().max(6) }),
    run: async (input) => ({ status: 'ok', summary: `made ${JSON.stringify(input)}`, handles: [] }),
  }),
])

describe('spec 048 tools_run', () => {
  it('AC-24 runs a loaded tool with validated input and returns its outcome unchanged', async () => {
    const { run } = discoveryFixture([], [echo])
    const { ctx } = fakeContext(fakeSession(['logo_create']))
    const out = await run.run({ name: 'logo_create', input: { name: 'Kine', concepts: 3 } }, ctx)
    expect(out).toEqual({ status: 'ok', summary: 'made {"name":"Kine","concepts":3}', handles: [] })
  })

  it('AC-24 invalid input → error with the fields to fix; the tool does not run', async () => {
    const { run } = discoveryFixture([], [echo])
    const out = await run.run(
      { name: 'logo_create', input: { name: '' } },
      fakeContext(fakeSession(['logo_create'])).ctx,
    )
    expect(out.status).toBe('error')
    expect(out.status === 'error' && out.fix).toMatch(/name/)
    expect(out.status === 'error' && out.fix).toMatch(/concepts/)
  })

  it('AC-24 a tool that is not loaded is refused with a tools_load fix', async () => {
    const { run } = discoveryFixture([], [echo])
    const out = await run.run({ name: 'logo_create', input: {} }, fakeContext().ctx)
    expect(out).toMatchObject({ status: 'error' })
    expect(out.status === 'error' && out.fix).toMatch(/tools_load/)
  })

  it('AC-24 discovery tools cannot be run through tools_run', async () => {
    const { run } = discoveryFixture()
    const out = await run.run({ name: 'tools_find', input: { query: 'video' } }, fakeContext().ctx)
    expect(out.status).toBe('error')
  })

  it('AC-24 tombstoned names answer with the replacement', async () => {
    const { run } = discoveryFixture()
    const out = await run.run(
      { name: 'video_render', input: {} },
      fakeContext(fakeSession(['video_render'])).ctx,
    )
    expect(out.status).toBe('error')
    expect(JSON.stringify(out)).toMatch(/video_render_draft/)
  })
})
