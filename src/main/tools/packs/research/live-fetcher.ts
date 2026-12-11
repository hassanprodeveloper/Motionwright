import { followGuarded } from './guard'
import type { Hop, Resolver } from './guard'
import { extractPage } from './page-extract'
import type { PageFetcher } from './ports'
import { createRobots } from './robots'

export { MAX_REDIRECTS } from './guard'
export type { Resolver } from './guard'

export const MAX_PAGE_BYTES = 2 * 1024 * 1024
const MAX_ROBOTS_BYTES = 512 * 1024
const HTML = /^(text\/html|application\/xhtml\+xml)\b/i

/** One HTTP GET to an already-checked address (the socket must connect to `at`, not re-resolve). */
export type Transport = (
  url: URL,
  at: { address: string; family: 4 | 6 },
  opts: { accept: string; maxBytes: number; signal: AbortSignal },
) => Promise<
  { status: number; location?: string; contentType?: string; body: Buffer } | { error: string }
>

export type PageFetcherOptions = {
  /** `Motionwright/<version>` */
  userAgent: string
  resolve: Resolver
  transport: Transport
}

type RobotsAnswer = { status: number; body: string } | { error: string }

/**
 * The live page reader (spec 052, rules from spec 011). Rules: http(s) on ports 80/443 only, no
 * credentials, every resolved address public, up to 3 redirects each checked again, robots.txt per host
 * (4xx = allowed, 5xx or error = refused), HTML only, readable text extracted to Markdown with a title.
 */
export const createPageFetcher = ({
  userAgent,
  resolve,
  transport,
}: PageFetcherOptions): PageFetcher => {
  const robots = createRobots({
    userAgent: userAgent.split('/')[0] ?? userAgent,
    fetchRobots: async (robotsUrl, signal) => {
      const got = await followGuarded<RobotsAnswer>(robotsUrl, {
        resolve,
        hop: async (url, at): Promise<Hop<RobotsAnswer>> => {
          const r = await transport(url, at, {
            accept: 'text/plain',
            maxBytes: MAX_ROBOTS_BYTES,
            signal,
          })
          if ('error' in r) return { kind: 'done', value: r }
          if (r.location && r.status >= 300) return { kind: 'redirect', location: r.location }
          return { kind: 'done', value: { status: r.status, body: r.body.toString('utf8') } }
        },
      })
      return got.ok ? got.value : { error: got.error }
    },
  })

  return {
    fetch: async (raw, signal) => {
      if (signal.aborted) return { ok: false, error: 'Cancelled' }
      const html = await followGuarded<string>(raw, {
        resolve,
        hop: async (url, at): Promise<Hop<string>> => {
          const allowed = await robots.check(url, signal)
          if (!allowed.ok) return { kind: 'fail', error: allowed.error }
          const r = await transport(url, at, {
            accept: 'text/html,application/xhtml+xml',
            maxBytes: MAX_PAGE_BYTES,
            signal,
          })
          if ('error' in r) return { kind: 'fail', error: r.error }
          if (r.location && r.status >= 300) return { kind: 'redirect', location: r.location }
          if (r.status < 200 || r.status >= 300)
            return { kind: 'fail', error: `The page answered with status ${r.status}.` }
          if (!HTML.test(r.contentType ?? ''))
            return { kind: 'fail', error: 'Only web pages (HTML) can be read, not other files.' }
          return { kind: 'done', value: r.body.toString('utf8') }
        },
      })
      if (!html.ok) return { ok: false, error: html.error }
      try {
        return { ok: true, ...(await extractPage(html.value, html.finalUrl)) }
      } catch {
        return { ok: false, error: 'The page text could not be read.' }
      }
    },
  }
}
