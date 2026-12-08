import { describe, expect, it } from 'vitest'
import { runPageFetcherContract, runSearcherContract } from './contract-suite'
import { createFakePageFetcher, createFakeSearcher } from './fake'

runSearcherContract('FakeSearcher', {
  normal: () => createFakeSearcher(),
  hanging: () => createFakeSearcher({ hang: true }),
})

runPageFetcherContract('FakePageFetcher', {
  normal: () => createFakePageFetcher(),
  hanging: () => createFakePageFetcher({ hang: true }),
})

describe('fakes', () => {
  it('record what they were asked', async () => {
    const s = createFakeSearcher()
    await s.search('one two', new AbortController().signal)
    expect(s.queries).toEqual(['one two'])
    const p = createFakePageFetcher()
    await p.fetch('https://a.com/', new AbortController().signal)
    expect(p.urls).toEqual(['https://a.com/'])
  })
  it('can fail on purpose', async () => {
    const s = createFakeSearcher({ fail: { ok: false, error: 'nope', unavailable: true } })
    expect(await s.search('abc', new AbortController().signal)).toEqual({
      ok: false,
      error: 'nope',
      unavailable: true,
    })
  })
})
