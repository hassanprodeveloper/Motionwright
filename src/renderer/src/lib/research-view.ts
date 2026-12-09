import type { ResearchBlock, SearchResult } from '@shared/research'

/** First-use notice (ADR 0012, spec 011). The page wording is for owner review (open question 4). */
export const NOTICE_TEXT =
  'Search text goes out to the web through Claude. Your files and brand assets never do. Pages you or the search chose are opened from your computer, so those sites see your address.'

export const settingsPrivacyText = (isOn: boolean): string =>
  isOn
    ? 'Your prompts go to Claude, as always. With web research on, search text also goes to the web through Claude, and pages you or the search chose are opened from your computer. Your files, brand assets and voices never leave your computer.'
    : 'Your prompts still go to Claude. With web research off, nothing is searched and no page is opened.'

/** The site of an address, without "www.". */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export const sourceLabel = (s: Pick<SearchResult, 'title' | 'url'>): string =>
  `${s.title} · ${hostOf(s.url)}`

/** Title and site of a source; the title is dropped when it only repeats the site ("github.com"). */
export function sourceParts(s: Pick<SearchResult, 'title' | 'url'>): {
  title: string
  host: string
} {
  const host = hostOf(s.url)
  const title = s.title.trim()
  const same = (t: string) => t.toLowerCase().replace(/^www\./, '') === host.toLowerCase()
  return { title: !title || same(title) ? '' : title, host }
}

/** The collapsed row: "Searched the web · 8 sources", or what page was read. */
export function researchRowLabel(b: ResearchBlock): string {
  if (b.kind === 'page') return researchHeading(b)
  if (b.state === 'searching') return 'Searching the web…'
  if (b.state === 'failed') return 'Web search failed'
  const n = b.sources.length
  return n === 0
    ? 'Searched the web · no sources'
    : `Searched the web · ${n} ${n === 1 ? 'source' : 'sources'}`
}

export function researchHeading(b: ResearchBlock): string {
  if (b.kind === 'search') return `Searched the web for “${b.query}”`
  return `Read a page: ${b.title ?? (b.url ? hostOf(b.url) : b.query)}`
}

export function researchStatus(b: ResearchBlock): string {
  if (b.state === 'searching') return b.kind === 'page' ? 'Reading…' : 'Searching…'
  if (b.state === 'failed') return b.error ?? 'The search did not finish.'
  if (b.fromCache) return 'From earlier in this chat'
  if (b.kind === 'page') return 'Page read'
  const n = b.sources.length
  return n === 0 ? 'No sources found.' : `${n} ${n === 1 ? 'source' : 'sources'}`
}

export type SwitchView = { isOn: boolean; isDisabled: boolean; hint?: string }

/** The per-generation switch: it can be turned on only while the app switch is on. */
export function switchView(s: { app: boolean; generation: boolean }): SwitchView {
  if (!s.app)
    return { isOn: false, isDisabled: true, hint: 'Web research is turned off in Settings.' }
  return { isOn: s.generation, isDisabled: false }
}
