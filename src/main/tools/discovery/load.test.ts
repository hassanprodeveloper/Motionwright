import { describe, expect, it } from 'vitest'
import type { ToolOutcome } from '@shared/tools/manifest'
import { MAX_LOADED_TOOLS } from '@shared/tools/platform'
import { fakeContext, fakeSession } from '../catalog/fakes'
import { discoveryFixture } from './fixture'

/** Every text field of an outcome (summary, error, fix, and `detail` once kernel request 2 lands). */
const text = (o: ToolOutcome): string =>
  Object.values(o)
    .filter((v): v is string => typeof v === 'string')
    .join('\n')

describe('spec 048 tools_load', () => {
  it('AC-20 appends new names once, in order, with one updateState call', async () => {
    const { load } = discoveryFixture()
    const { ctx, patches, kinds } = fakeContext(fakeSession(['video_create']))
    const out = await load.run(
      { names: ['video_render_draft', 'video_create', 'image_write'] },
      ctx,
    )
    expect(out.status).toBe('ok')
    expect(patches).toEqual([
      { loadedTools: ['video_create', 'video_render_draft', 'image_write'] },
    ])
    expect(kinds).toEqual(['function'])
  })

  it('AC-20 core tools and already-loaded tools change nothing', async () => {
    const { load } = discoveryFixture()
    const { ctx, patches } = fakeContext(fakeSession(['video_create']))
    const out = await load.run({ names: ['studio_ask_questions', 'video_create'] }, ctx)
    expect(out.status).toBe('ok')
    expect(patches).toEqual([])
  })

  it('AC-21 puts the pack skill and input schemas in detail; says listed next turn, tools_run now', async () => {
    const { load } = discoveryFixture()
    const first = await load.run({ names: ['video_create'] }, fakeContext().ctx)
    expect(first.status).toBe('ok')
    const detail = first.status === 'ok' ? (first.detail ?? '') : ''
    expect(detail).toContain('VIDEO SKILL')
    expect(detail).toMatch(/"text"/)
    expect(text(first)).toMatch(/next turn/i)
    expect(text(first)).toMatch(/tools_run/)
  })

  it('AC-21 returns the skill again for an already loaded pack (recovery after compaction)', async () => {
    const { load } = discoveryFixture()
    const again = await load.run(
      { names: ['video_create'] },
      fakeContext(fakeSession(['video_create'])).ctx,
    )
    expect(again.status === 'ok' && again.detail).toContain('VIDEO SKILL')
    expect(text(again)).not.toContain('IMAGE SKILL')
  })

  it('AC-22 refuses unknown, tombstoned and unavailable tools with a hint, loading the rest', async () => {
    const { load } = discoveryFixture(['speech'])
    const { ctx, patches } = fakeContext()
    const out = await load.run(
      { names: ['nope_tool', 'video_render', 'audio_make_voiceover', 'video_create'] },
      ctx,
    )
    expect(out.status).toBe('ok')
    expect(text(out)).toMatch(/tools_find/)
    expect(text(out)).toMatch(/video_render_draft/)
    expect(text(out)).toMatch(/Install speech/)
    expect(patches).toEqual([{ loadedTools: ['video_create'] }])
  })

  it('AC-22 refuses with status error when nothing could be loaded', async () => {
    const { load } = discoveryFixture()
    const out = await load.run({ names: ['nope_tool'] }, fakeContext().ctx)
    expect(out).toMatchObject({ status: 'error' })
    expect(out.status === 'error' && out.fix).toMatch(/tools_find/)
  })

  it('AC-23 refuses past MAX_LOADED_TOOLS', async () => {
    const { load } = discoveryFixture()
    const full = Array.from({ length: MAX_LOADED_TOOLS }, (_, i) => `video_x${i}`)
    const { ctx, patches } = fakeContext(fakeSession(full))
    const out = await load.run({ names: ['video_create'] }, ctx)
    expect(out.status).toBe('error')
    expect(patches).toEqual([])
  })

  it("AC-20 two parallel loads in one turn keep both packs' tools (function-form update)", async () => {
    const { load } = discoveryFixture()
    const a = fakeContext(fakeSession())
    const b = fakeContext(a.ctx.session, a.store)
    await Promise.all([
      load.run({ names: ['video_create'] }, a.ctx),
      load.run({ names: ['image_write'] }, b.ctx),
    ])
    expect([...a.store.current().state.loadedTools].sort()).toEqual(['image_write', 'video_create'])
  })
})
