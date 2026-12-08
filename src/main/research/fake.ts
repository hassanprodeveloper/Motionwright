import type { SearchResult } from '@shared/research'
import type { PageFetcher, PageOutcome, SearchOutcome, Searcher } from './port'

const abortedError = { ok: false, error: 'Cancelled' } as const

/** Resolves with `abortedError` as soon as the signal aborts. */
const untilAborted = (signal: AbortSignal): Promise<typeof abortedError> =>
  new Promise((resolve) => {
    if (signal.aborted) return resolve(abortedError)
    signal.addEventListener('abort', () => resolve(abortedError), { once: true })
  })

export type FakeSearcherOptions = {
  results?: SearchResult[]
  /** Never answers until aborted. */
  hang?: boolean
  fail?: Extract<SearchOutcome, { ok: false }>
}

export const sampleResults: SearchResult[] = [
  {
    title: 'Kinetic typography: the what, why and how',
    url: 'https://www.linearity.io/blog/kinetic-typography/',
  },
  {
    title: 'Kinetic Typography: 50+ Amazing Video Examples',
    url: 'https://wyzowl.com/kinetic-typography/',
  },
]

/** A searcher with no network. It records the queries it was asked. */
export function createFakeSearcher(options: FakeSearcherOptions = {}): Searcher & {
  queries: string[]
} {
  const queries: string[] = []
  return {
    queries,
    search: async (query, signal) => {
      queries.push(query)
      if (options.hang) return untilAborted(signal)
      if (signal.aborted) return abortedError
      return options.fail ?? { ok: true, results: options.results ?? sampleResults }
    },
  }
}

export type FakePageOptions = {
  page?: { title: string; site: string; markdown: string }
  hang?: boolean
  fail?: string
}

/** A page fetcher with no network. It records the addresses it was asked for. */
export function createFakePageFetcher(options: FakePageOptions = {}): PageFetcher & {
  urls: string[]
} {
  const urls: string[] = []
  return {
    urls,
    fetch: async (url, signal): Promise<PageOutcome> => {
      urls.push(url)
      if (options.hang) return untilAborted(signal)
      if (signal.aborted) return abortedError
      if (options.fail) return { ok: false, error: options.fail }
      return {
        ok: true,
        ...(options.page ?? { title: 'Example', site: 'example.com', markdown: 'Some page text.' }),
      }
    },
  }
}
