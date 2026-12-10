import { describe, expect, it } from 'vitest'
import type { FakeStep } from '../../../engine/fake'
import { fakeResearchDeps } from '../../../tools/packs/research/fakes'
import { buildKit, load, run } from './eval-kit'

const TURN: FakeStep[] = [
  load('research_search_web', 'research_fetch_page'),
  run('research_search_web', { query: 'kinetic typography trends' }),
  run('research_fetch_page', { url: 'https://example.com/kinetic' }),
  { stream: 'Here is what I found.' },
]

const ports = () => {
  const { deps, calls } = fakeResearchDeps()
  return { calls, packPorts: { research: { searcher: deps.searcher, fetcher: deps.fetcher } } }
}

describe('eval: research (spec 046)', () => {
  it('search then fetch show research cards with sources and read the page', async () => {
    const { calls, packPorts } = ports()
    const kit = await buildKit(TURN, { packPorts })
    const id = await kit.create('What is trending in kinetic type?')
    await kit.harness.runner.idle(id)

    const cards = (await kit.blocks(id)).filter((b) => b.type === 'research')
    expect(cards.map((c) => [c.kind, c.state])).toEqual([
      ['search', 'done'],
      ['page', 'done'],
    ])
    expect(cards[0]?.sources.map((s) => s.url)).toContain('https://example.com/kinetic')
    expect(cards[0]?.notice).toBe(true)
    expect(calls).toEqual([
      'search:kinetic typography trends',
      'fetch:https://example.com/kinetic',
    ])
  })

  it('with research turned off the tools are unavailable and no network call is made', async () => {
    const { calls, packPorts } = ports()
    const kit = await buildKit(TURN, { packPorts })
    await kit.settings.update({ researchEnabled: false })
    const id = await kit.create('What is trending in kinetic type?')
    await kit.harness.runner.idle(id)

    expect(calls).toEqual([])
    expect((await kit.blocks(id)).some((b) => b.type === 'research')).toBe(false)
    const failed = (await kit.blocks(id)).filter((b) => b.type === 'tool-call' && b.state === 'failed')
    expect(failed.length).toBeGreaterThan(0)
  })
})
