import type { SearchResult } from '@shared/research'
import type { PageOutcome, ResearchDeps, SearchOutcome } from './ports'

/** Test fakes for the research pack (spec 052). `calls` records every network call. */
export function fakeResearchDeps(
  o: {
    results?: SearchResult[]
    search?: SearchOutcome
    page?: PageOutcome
    enabled?: boolean
    userTexts?: string[]
  } = {},
) {
  const calls: string[] = []
  const deps: ResearchDeps = {
    searcher: {
      search: async (q) => {
        calls.push(`search:${q}`)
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
    isEnabled: async () => o.enabled ?? true,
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
