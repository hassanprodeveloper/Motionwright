import { describe, expect, it } from 'vitest'
import { ToolCard } from '@shared/tools/manifest'
import { fakeContext, fakeSession } from '../catalog/fakes'
import { discoveryFixture } from './fixture'

const cardsOf = (summary: string) => ToolCard.array().parse(JSON.parse(summary))

describe('spec 048 tools_find', () => {
  it('AC-19 is a core tool of the discovery pack', () => {
    const { discovery } = discoveryFixture()
    expect(discovery.manifest.id).toBe('tools')
    expect(discovery.tools.map((t) => [t.manifest.name, t.manifest.core])).toEqual([
      ['tools_find', true],
      ['tools_load', true],
      ['tools_run', true],
    ])
  })

  it('AC-19 returns cards as JSON with loaded flags from the session', async () => {
    const { find } = discoveryFixture()
    const { ctx } = fakeContext(fakeSession(['image_write']))
    const out = await find.run({ query: 'youtube thumbnail' }, ctx)
    expect(out.status).toBe('ok')
    if (out.status !== 'ok') return
    const cards = cardsOf(out.summary)
    expect(cards[0]).toMatchObject({ name: 'image_write', loaded: true })
  })

  it('AC-19 narrows to a pack and honours the limit', async () => {
    const { find } = discoveryFixture()
    const out = await find.run(
      { query: 'render video draft', pack: 'video', limit: 1 },
      fakeContext().ctx,
    )
    if (out.status !== 'ok') throw new Error(out.status)
    expect(cardsOf(out.summary).map((c) => c.name)).toEqual(['video_render_draft'])
  })

  it('AC-19 no hits → ok with a hint to try other words', async () => {
    const { find } = discoveryFixture()
    const out = await find.run({ query: 'zzqx' }, fakeContext().ctx)
    expect(out).toMatchObject({ status: 'ok' })
    expect(JSON.stringify(out)).toMatch(/other words/i)
  })
})
