import type { SearchResult } from '@shared/research'
import type { PageOutcome, ResearchDeps, SearchOutcome } from './ports'

/** Test fakes for the research pack (spec 052). `calls` records every network call. */
export function fakeResearchDeps(
  o: {
    results?: SearchResult[]
    search?: SearchOutcome
    page?: PageOutcome
    /** A list is read one value per call (the switch can flip between calls). */
    enabled?: boolean | boolean[]
    userTexts?: string[]
  } = {},
) {
  const calls: string[] = []
  let enabledReads = 0
  const deps: ResearchDeps = {
    searcher: {
      search: async (q) => {
        calls.push(`search:${q}`)
        await new Promise((r) => setTimeout(r, 2))
        return o.search ?? { ok: true, results: o.results ?? RESULTS }
      },
    },
    fetcher: {
      fetch: async (url) => {
        calls.push(`fetch:${url}`)
        return (
          o.page ?? {
            ok: true,
            title: 'Kinetic type',
            site: 'example.com',
            markdown: '# Kinetic type\n\nWords that move.',
          }
        )
      },
    },
    isEnabled: async () => {
      if (!Array.isArray(o.enabled)) return o.enabled ?? true
      return o.enabled[Math.min(enabledReads++, o.enabled.length - 1)] ?? true
    },
    userTexts: async () => o.userTexts ?? [],
  }
  return { deps, calls }
}

export const RESULTS: SearchResult[] = [
  {
    title: '<b>Kinetic</b> typography guide',
    url: 'https://example.com/kinetic',
    snippet: 'How words move.',
  },
  { title: 'Retro intros', url: 'https://example.org/retro' },
]
