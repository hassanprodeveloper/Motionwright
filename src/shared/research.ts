import { z } from 'zod'
import { Stamp } from './stamp'

/** Web research (spec 011, ADR 0012). Search results and fetched pages are untrusted data. */

export const MAX_SOURCES = 8
export const QUERY_MIN = 3
export const QUERY_MAX = 200

const httpUrl = z.string().refine(
  (u) => {
    try {
      const p = new URL(u)
      return (p.protocol === 'https:' || p.protocol === 'http:') && p.hostname !== ''
    } catch {
      return false
    }
  },
  { message: 'Only http(s) addresses are allowed' },
)

export const SearchResult = z.object({
  title: z.string(),
  url: httpUrl,
  snippet: z.string().optional(),
})
export type SearchResult = z.infer<typeof SearchResult>

/** `<generation>/research/<hash>.json` */
export const ResearchRecord = z.object({
  query: z.string(),
  at: z.string(),
  results: z.array(SearchResult),
})
export type ResearchRecord = z.infer<typeof ResearchRecord>

/** `<generation>/research/pages/<hash>.json` */
export const PageRecord = z.object({
  url: httpUrl,
  at: z.string(),
  title: z.string(),
  markdown: z.string(),
})
export type PageRecord = z.infer<typeof PageRecord>

export const ResearchState = z.enum(['searching', 'done', 'failed'])

/** The chat block for one search or one page read. */
export const ResearchBlock = z.object({
  type: z.literal('research'),
  at: Stamp,
  id: z.string().min(1),
  kind: z.enum(['search', 'page']),
  /** The search text; for a page, the address that was asked for. */
  query: z.string(),
  state: ResearchState,
  sources: z.array(SearchResult).max(MAX_SOURCES),
  /** Page blocks: the address and the page title. */
  url: httpUrl.optional(),
  title: z.string().optional(),
  fromCache: z.boolean().optional(),
  /** The first research block of a generation carries the privacy notice. */
  notice: z.boolean().optional(),
  error: z.string().optional(),
})
export type ResearchBlock = z.infer<typeof ResearchBlock>
