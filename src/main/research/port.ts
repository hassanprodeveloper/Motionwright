import type { SearchResult } from '@shared/research'

export type SearchOutcome =
  | { ok: true; results: SearchResult[] }
  /** `unavailable` is true when the plan or region has no web search, so the block can say so. */
  | { ok: false; error: string; unavailable?: boolean }

/** Capability (ADR 0003): one web search. Never throws; stops promptly when the signal aborts. */
export type Searcher = { search: (query: string, signal: AbortSignal) => Promise<SearchOutcome> }

export type PageOutcome =
  { ok: true; title: string; site: string; markdown: string } | { ok: false; error: string }

/** Capability (ADR 0003): read one public page as text. Never throws; stops when the signal aborts. */
export type PageFetcher = { fetch: (url: string, signal: AbortSignal) => Promise<PageOutcome> }
