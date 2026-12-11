import type { SearchResult } from '@shared/research'
import { notImplemented } from '../../../harness/not-implemented'

export type SearchOutcome =
  | { ok: true; results: SearchResult[] }
  /** `unavailable` is true when the plan or region has no web search, so the block can say so. */
  | { ok: false; error: string; unavailable?: boolean }

/** One web search (today through the Claude CLI's web search). Never throws; stops when the signal aborts. */
export type Searcher = { search: (query: string, signal: AbortSignal) => Promise<SearchOutcome> }

export type PageOutcome =
  { ok: true; title: string; site: string; markdown: string } | { ok: false; error: string }

/** Reads one public page as Markdown through the fetch guard and robots.txt. Never throws. */
export type PageFetcher = { fetch: (url: string, signal: AbortSignal) => Promise<PageOutcome> }

/**
 * What the research tools need beyond `ToolContext` (spec 052). Phase 2 wires: `isEnabled` from W4's
 * settings (`research` switch, read at every call), `userTexts` from W4's `ChatLog.read` (user text blocks;
 * the kernel gives tools no chat reader), `searcher` from the engine adapter, `fetcher` = `createPageFetcher`.
 */
export type ResearchDeps = {
  searcher: Searcher
  fetcher: PageFetcher
  /** The global research switch (setting `research`), read at call time. */
  isEnabled: () => Promise<boolean>
  /** Text the user wrote in this session's chat, for addresses they gave. */
  userTexts: (sessionId: string) => Promise<string[]>
}

export const liveResearchDeps: ResearchDeps = {
  searcher: { search: () => notImplemented('research searcher (wired in Phase 2)') },
  fetcher: { fetch: () => notImplemented('research page fetcher (wired in Phase 2)') },
  isEnabled: () => notImplemented('research isEnabled (wired in Phase 2)'),
  userTexts: () => notImplemented('research userTexts (wired in Phase 2)'),
}
