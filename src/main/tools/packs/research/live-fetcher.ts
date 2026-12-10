import { notImplemented } from '../../../harness/not-implemented'
import type { PageFetcher } from './ports'

export const MAX_REDIRECTS = 3

/** One HTTP GET to an already-checked address (the socket must connect to `at`, not re-resolve). */
export type Transport = (
  url: URL,
  at: { address: string; family: 4 | 6 },
  opts: { accept: string; maxBytes: number; signal: AbortSignal },
) => Promise<
  { status: number; location?: string; contentType?: string; body: Buffer } | { error: string }
>

export type Resolver = (host: string) => Promise<{ address: string; family: number }[]>

export type PageFetcherOptions = {
  userAgent: string
  resolve: Resolver
  transport: Transport
}

/**
 * The live page reader (spec 052, rules from spec 011). Phase 1 moves `src/main/research/{fetch-guard,robots,
 * guarded-get,http-get,http-page-fetcher,page-extract}.ts` here. Rules: http(s) on ports 80/443 only, no
 * credentials, every resolved address public (no loopback, private, link-local, CGNAT, multicast, mapped
 * IPv4), up to 3 redirects each checked again, robots.txt per host (4xx = allowed, 5xx or error = refused),
 * HTML only, readable text extracted to Markdown with a title.
 */
export const createPageFetcher = (opts: PageFetcherOptions): PageFetcher => ({
  fetch: async (url) => notImplemented(`createPageFetcher(${opts.userAgent}).fetch(${url})`),
})
