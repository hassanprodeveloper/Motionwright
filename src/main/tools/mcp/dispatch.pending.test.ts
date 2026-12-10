import { describe, expect, it } from 'vitest'
import { RESULT_SUMMARY_MAX } from '@shared/tools/manifest'
import type { ToolOutcome } from '@shared/tools/manifest'
import { TRUNCATED_MARK } from '@shared/tools/platform'
import { fakeContext, fakePack, fakeTool } from '../catalog/fakes'
import { discoveryFixture } from '../discovery/fixture'
import type { ToolDefinition } from '../types'
import { dispatch, truncate } from './dispatch'

let ran = 0
const tool = (name: string, run: ToolDefinition['run']) => fakeTool(name, 'logo', { run })
const logo = fakePack('logo', [
  tool('logo_ok', async () => {
    ran++
    return { status: 'ok', summary: 'fine', handles: [] }
  }),
  tool('logo_throw', async () => {
    throw new Error('disk full')
  }),
  tool('logo_bad', async () => ({ status: 'weird' }) as unknown as ToolOutcome),
  tool('logo_long', async () => ({
    status: 'ok',
    summary: 'x'.repeat(RESULT_SUMMARY_MAX + 500),
    handles: [],
  })),
  tool(
    'logo_wait',
    (_input, ctx) =>
      new Promise((_resolve, reject) =>
        ctx.signal.addEventListener('abort', () => reject(new Error('aborted'))),
      ),
  ),
])

const setup = () => {
  const { registry, catalog } = discoveryFixture(['speech'], [logo])
  return { deps: { registry, catalog }, ctx: fakeContext().ctx }
}

describe('spec 048 dispatch', () => {
  it('AC-25 tombstoned, unknown and unavailable tools are refused with a fix; nothing runs', async () => {
    const { deps, ctx } = setup()
    const tomb = await dispatch(deps, 'video_render', {}, ctx)
    expect(tomb).toMatchObject({ status: 'error' })
    expect(JSON.stringify(tomb)).toMatch(/removed.*video_render_draft/i)
    const unknown = await dispatch(deps, 'nope_tool', {}, ctx)
    expect(unknown.status === 'error' && unknown.fix).toMatch(/tools_find/)
    const missing = await dispatch(deps, 'audio_make_voiceover', { text: 'hi' }, ctx)
    expect(missing.status === 'error' && missing.fix).toMatch(/Install speech/)
  })

  it('AC-25 invalid input lists each field to fix and does not run the tool', async () => {
    const { deps, ctx } = setup()
    ran = 0
    const out = await dispatch(deps, 'logo_ok', { text: 5 }, ctx)
    expect(out.status === 'error' && out.fix).toMatch(/text/)
    expect(ran).toBe(0)
    expect(await dispatch(deps, 'logo_ok', { text: 'go' }, ctx)).toEqual({
      status: 'ok',
      summary: 'fine',
      handles: [],
    })
    expect(ran).toBe(1)
  })

  it('AC-26 a throw becomes an error with the message only', async () => {
    const { deps, ctx } = setup()
    const out = await dispatch(deps, 'logo_throw', { text: 'go' }, ctx)
    expect(out).toMatchObject({ status: 'error', error: expect.stringContaining('disk full') })
    expect(JSON.stringify(out)).not.toMatch(/at .*\.ts/)
  })

  it('AC-26 an invalid outcome becomes an error', async () => {
    const { deps, ctx } = setup()
    const out = await dispatch(deps, 'logo_bad', { text: 'go' }, ctx)
    expect(out.status === 'error' && out.error).toMatch(/invalid result/i)
  })

  it('AC-26 an aborted call answers "Cancelled."', async () => {
    const { deps } = setup()
    const ac = new AbortController()
    const { ctx } = fakeContext()
    const pending = dispatch(deps, 'logo_wait', { text: 'go' }, { ...ctx, signal: ac.signal })
    ac.abort()
    expect(await pending).toMatchObject({ status: 'error', error: 'Cancelled.' })
  })

  it('AC-26 over-long text is cut to its limit with the truncation mark', async () => {
    const { deps, ctx } = setup()
    const out = await dispatch(deps, 'logo_long', { text: 'go' }, ctx)
    expect(out.status).toBe('ok')
    if (out.status !== 'ok') return
    expect(out.summary.length).toBe(RESULT_SUMMARY_MAX)
    expect(out.summary.endsWith(TRUNCATED_MARK)).toBe(true)
    expect(truncate('short', 10)).toBe('short')
  })
})
