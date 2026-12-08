import { lookup } from 'node:dns/promises'
import { followGuarded } from './fetch-guard'
import type { Hop, Relax, Resolver } from './fetch-guard'
import { httpGet } from './http-get'
import { extractPage } from './page-extract'
import type { PageFetcher } from './port'
import { createRobots } from './robots'

export const MAX_PAGE_BYTES = 2 * 1024 * 1024
const MAX_ROBOTS_BYTES = 512 * 1024
const HTML = /^(text\/html|application\/xhtml\+xml)\b/i

type Options = {
  /** `Motionwright/<version>` */
  userAgent: string
  resolve?: Resolver
  pageTimeoutMs?: number
  robotsTimeoutMs?: number
  /** Test seam only (talk to a local server). The app never sets it. */
  relax?: Relax
}

/** Reads one public page with Node http(s), through the whole fetch guard and robots.txt (spec 011). */
export function createHttpPageFetcher(options: Options): PageFetcher {
  const { userAgent, relax } = options
  const resolve: Resolver = options.resolve ?? ((host) => lookup(host, { all: true }))
  const pageTimeoutMs = options.pageTimeoutMs ?? 15_000
  const robotsTimeoutMs = options.robotsTimeoutMs ?? 5_000
  const product = userAgent.split('/')[0] ?? userAgent

  const robots = createRobots({
    userAgent: product,
    fetchRobots: async (robotsUrl, signal = new AbortController().signal) => {
      const got = await followGuarded<{ status: number; body: string } | { error: string }>(
        robotsUrl,
        {
          resolve,
          relax,
          hop: async (
            url,
            at,
          ): Promise<Hop<{ status: number; body: string } | { error: string }>> => {
            const r = await httpGet(url, at, {
              userAgent,
              accept: 'text/plain',
              maxBytes: MAX_ROBOTS_BYTES,
              timeoutMs: robotsTimeoutMs,
              signal,
            })
            if ('error' in r) return { kind: 'done', value: r }
            if (r.location && r.status >= 300) return { kind: 'redirect', location: r.location }
            return { kind: 'done', value: { status: r.status, body: r.body.toString('utf8') } }
          },
        },
      )
      return got.ok ? got.value : { error: got.error }
    },
  })

  return {
    fetch: async (raw, signal) => {
      if (signal.aborted) return { ok: false, error: 'Cancelled' }
      const html = await followGuarded<string>(raw, {
        resolve,
        relax,
        hop: async (url, at): Promise<Hop<string>> => {
          const allowed = await robots.check(url, signal)
          if (!allowed.ok) return { kind: 'fail', error: allowed.error }
          const r = await httpGet(url, at, {
            userAgent,
            accept: 'text/html,application/xhtml+xml',
            maxBytes: MAX_PAGE_BYTES,
            timeoutMs: pageTimeoutMs,
            signal,
          })
          if ('error' in r) return { kind: 'fail', error: r.error }
          if (r.location && r.status >= 300) return { kind: 'redirect', location: r.location }
          if (r.status < 200 || r.status >= 300)
            return { kind: 'fail', error: `The page answered with status ${r.status}.` }
          if (!HTML.test(r.contentType))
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
