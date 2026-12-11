import { describe, expect, it } from 'vitest'
import { fakeCtx } from '../studio/fakes'
import { fakeResearchDeps } from './fakes'
import { createSearchWeb } from './search-web'
import { OFF_MESSAGE } from './text'

type Ctx = Awaited<ReturnType<typeof fakeCtx>>
const search = (tool: ReturnType<typeof createSearchWeb>, ctx: Ctx, query: string) =>
  tool.run(tool.input.parse({ query }), ctx)

describe('research_search_web (spec 052)', () => {
  it('AC-24: shows a research block (searching, then patched to done) and returns cleaned results as untrusted data', async () => {
    const { deps, calls } = fakeResearchDeps()
    const ctx = await fakeCtx()
    const out = await search(createSearchWeb(deps), ctx, 'kinetic typography')
    expect(calls).toEqual(['search:kinetic typography'])
    expect(out.status).toBe('ok')
    if (out.status === 'ok') {
      expect(out.summary).toContain('<search_results untrusted="true">')
      expect(out.summary).toContain('https://example.com/kinetic')
      expect(out.summary).not.toContain('<b>')
    }
    expect(ctx.emitted).toHaveLength(1)
    expect(ctx.emitted[0]).toMatchObject({ type: 'research', state: 'searching', sources: [] })
    expect(ctx.patches).toHaveLength(1)
    expect(ctx.patches[0]).toMatchObject({ id: ctx.emitted[0]?.id, patch: { state: 'done' } })
    const block = ctx.blocks.at(-1)
    expect(block).toMatchObject({
      type: 'research',
      kind: 'search',
      state: 'done',
      query: 'kinetic typography',
    })
    if (block?.type === 'research') expect(block.sources).toHaveLength(2)
  })

  it('AC-24: only the first research block of a session carries the privacy notice', async () => {
    const { deps } = fakeResearchDeps()
    const ctx = await fakeCtx()
    const tool = createSearchWeb(deps)
    await search(tool, ctx, 'first topic')
    ctx.nextTurn()
    await search(tool, ctx, 'second topic')
    const notices = ctx.blocks.map((b) => (b.type === 'research' ? b.notice === true : false))
    expect(notices).toEqual([true, false])
  })

  it.each([
    'mail ann@example.com about it',
    'open /Users/ann/secret.txt',
    'see https://x.com/a',
    'order 123456789012',
  ])('AC-25: refuses "%s" before any search', async (q) => {
    const { deps, calls } = fakeResearchDeps()
    const ctx = await fakeCtx()
    expect((await search(createSearchWeb(deps), ctx, q)).status).toBe('error')
    expect(calls).toEqual([])
    expect(ctx.blocks).toEqual([])
  })

  it('AC-26: allows 3 searches per turn, refuses the 4th, and answers a repeat from the saved results', async () => {
    const { deps, calls } = fakeResearchDeps()
    const ctx = await fakeCtx()
    const tool = createSearchWeb(deps)
    for (const q of ['one topic', 'two topic', 'three topic'])
      expect((await search(tool, ctx, q)).status).toBe('ok')
    expect((await search(tool, ctx, 'four topic')).status).toBe('error')
    ctx.nextTurn()
    const again = await search(tool, ctx, 'one topic')
    expect(again.status).toBe('ok')
    expect(calls).toHaveLength(3)
    expect(ctx.blocks.at(-1)).toMatchObject({ type: 'research', fromCache: true })
  })

  it('AC-26: four searches started at once in one turn: exactly three run (per-session lock)', async () => {
    const { deps, calls } = fakeResearchDeps()
    const ctx = await fakeCtx()
    const tool = createSearchWeb(deps)
    const outs = await Promise.all(
      ['a topic', 'b topic', 'c topic', 'd topic'].map((q) => search(tool, ctx, q)),
    )
    expect(outs.filter((o) => o.status === 'ok')).toHaveLength(3)
    expect(outs.filter((o) => o.status === 'error')).toHaveLength(1)
    expect(calls).toHaveLength(3)
  })

  it('AC-27: the switch is read at every call: on, then off', async () => {
    const { deps, calls } = fakeResearchDeps({ enabled: [true, false] })
    const ctx = await fakeCtx()
    const tool = createSearchWeb(deps)
    expect((await search(tool, ctx, 'first topic')).status).toBe('ok')
    const off = await search(tool, ctx, 'second topic')
    expect(off.status === 'error' && off.error).toBe(OFF_MESSAGE)
    expect(calls).toEqual(['search:first topic'])
  })

  it('AC-27: when research is off, returns the off message with no block and no search', async () => {
    const { deps, calls } = fakeResearchDeps({ enabled: false })
    const ctx = await fakeCtx()
    const out = await search(createSearchWeb(deps), ctx, 'kinetic typography')
    expect(out.status === 'error' && out.error).toBe(OFF_MESSAGE)
    expect(calls).toEqual([])
    expect(ctx.blocks).toEqual([])
  })

  it('AC-28: a failed search shows a failed block and a recoverable error', async () => {
    const { deps } = fakeResearchDeps({
      search: { ok: false, error: 'Search is not available on this plan.', unavailable: true },
    })
    const ctx = await fakeCtx()
    const out = await search(createSearchWeb(deps), ctx, 'kinetic typography')
    expect(out.status).toBe('error')
    if (out.status === 'error') expect(out.error).toMatch(/not available.*continue without/is)
    expect(ctx.blocks.at(-1)).toMatchObject({ type: 'research', state: 'failed' })
  })
})
