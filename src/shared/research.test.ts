import { describe, expect, it } from 'vitest'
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
