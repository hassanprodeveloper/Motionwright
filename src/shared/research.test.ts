import { describe, expect, it } from 'vitest'
import { agentTools } from './agent-tools'
import { MessageBlock } from './blocks'
import { ipcContract } from './ipc/contract'
import { GenerationSettings } from './generation'
import { PageRecord, ResearchRecord, SearchResult } from './research'

const src = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ title: `t${i}`, url: `https://a.com/${i}` }))

describe('research schemas', () => {
  it('SearchResult needs a title and an http(s) url', () => {
    expect(SearchResult.safeParse({ title: 'A', url: 'https://a.com/x' }).success).toBe(true)
    expect(SearchResult.safeParse({ title: 'A', url: 'javascript:alert(1)' }).success).toBe(false)
    expect(SearchResult.safeParse({ title: 'A', url: 'file:///etc/passwd' }).success).toBe(false)
  })
  it('records hold what was saved', () => {
    expect(ResearchRecord.safeParse({ query: 'q', at: 'now', results: src(1) }).success).toBe(true)
    expect(
      PageRecord.safeParse({ url: 'https://a.com/', at: 'now', title: 'T', markdown: 'm' }).success,
    ).toBe(true)
  })
})

describe('research block', () => {
  it('accepts a search block and a page block, at most 8 sources', () => {
    const base = { type: 'research', id: 'r', state: 'done', query: 'q' }
    expect(
      MessageBlock.safeParse({ ...base, kind: 'search', sources: src(8), notice: true }).success,
    ).toBe(true)
    expect(MessageBlock.safeParse({ ...base, kind: 'search', sources: src(9) }).success).toBe(false)
    expect(
      MessageBlock.safeParse({
        ...base,
        kind: 'page',
        url: 'https://a.com/',
        title: 'T',
        sources: [],
      }).success,
    ).toBe(true)
    expect(
      MessageBlock.safeParse({ ...base, kind: 'search', state: 'weird', sources: [] }).success,
    ).toBe(false)
  })
})

describe('research tools', () => {
  it('search_web takes a query of 3 to 200 characters', () => {
    expect(agentTools.search_web.safeParse({ query: 'ab' }).success).toBe(false)
    expect(agentTools.search_web.safeParse({ query: 'kinetic type trends' }).success).toBe(true)
    expect(agentTools.search_web.safeParse({ query: 'x'.repeat(201) }).success).toBe(false)
  })
  it('fetch_page takes a url string', () => {
    expect(agentTools.fetch_page.safeParse({ url: 'https://a.com/' }).success).toBe(true)
    expect(agentTools.fetch_page.safeParse({}).success).toBe(false)
  })
  it('the agent cannot express the research switch', () => {
    expect(agentTools.update_settings.safeParse({ patch: { research: true } }).success).toBe(false)
  })
})

describe('research settings and channels', () => {
  it('the generation switch defaults to on', () => {
    expect(GenerationSettings.parse({ kind: 'video', destination: 'ad' }).research).toBe(true)
  })
  it('declares the three channels', () => {
    for (const c of ['settings:setResearch', 'generations:setResearch', 'research:openSource'])
      expect(Object.keys(ipcContract)).toContain(c)
  })
})
