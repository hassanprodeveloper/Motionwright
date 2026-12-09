import { describe, expect, it } from 'vitest'
import { SearchResult } from '@shared/research'
import type { PageFetcher, Searcher } from './port'

export type SearcherFactories = {
  /** A searcher that finds results. */
  normal: () => Searcher
  /** A searcher that never answers until aborted. */
  hanging: () => Searcher
}

/** The contract every Searcher adapter must pass (ADR 0003). */
export function runSearcherContract(name: string, make: SearcherFactories): void {
  describe(`Searcher contract: ${name}`, () => {
    it('returns at most 8 valid results and never throws', async () => {
      const out = await make
        .normal()
        .search('kinetic typography trends', new AbortController().signal)
      expect(out.ok).toBe(true)
      if (out.ok) {
        expect(out.results.length).toBeLessThanOrEqual(8)
        for (const r of out.results) expect(SearchResult.safeParse(r).success).toBe(true)
      }
    })
    it('stops promptly and reports a failure when aborted', async () => {
      const ctrl = new AbortController()
      const pending = make.hanging().search('kinetic typography trends', ctrl.signal)
      setTimeout(() => ctrl.abort(), 10)
      const out = await Promise.race([
        pending,
        new Promise<'late'>((r) => setTimeout(() => r('late'), 2000)),
      ])
      expect(out).not.toBe('late')
      expect(out).toMatchObject({ ok: false })
    })
    it('reports a failure when already aborted', async () => {
      const ctrl = new AbortController()
      ctrl.abort()
      expect(await make.hanging().search('x', ctrl.signal)).toMatchObject({ ok: false })
    })
  })
}

export type PageFetcherFactories = {
  normal: () => PageFetcher
  hanging: () => PageFetcher
}

/** The contract every PageFetcher adapter must pass (ADR 0003). */
export function runPageFetcherContract(name: string, make: PageFetcherFactories): void {
  describe(`PageFetcher contract: ${name}`, () => {
    it('returns a title and Markdown text', async () => {
      const out = await make.normal().fetch('https://example.com/', new AbortController().signal)
      expect(out.ok).toBe(true)
      if (out.ok) expect(out.markdown.length).toBeGreaterThan(0)
    })
    it('stops promptly and reports a failure when aborted', async () => {
      const ctrl = new AbortController()
      const pending = make.hanging().fetch('https://example.com/', ctrl.signal)
      setTimeout(() => ctrl.abort(), 10)
      const out = await Promise.race([
        pending,
        new Promise<'late'>((r) => setTimeout(() => r('late'), 2000)),
      ])
      expect(out).not.toBe('late')
      expect(out).toMatchObject({ ok: false })
    })
  })
}
