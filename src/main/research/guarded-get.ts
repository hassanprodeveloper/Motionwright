import { lookup } from 'node:dns/promises'
import { followGuarded } from './fetch-guard'
import type { Hop, Relax, Resolver } from './fetch-guard'
import { httpGet } from './http-get'
import { createRobots } from './robots'

export type GetOptions = {
  accept: string
  /** Reading stops at this many bytes. */
  maxBytes: number
  /** The content types that may be returned. */
  types: RegExp
}

export type GetOutcome =
  { ok: true; body: Buffer; contentType: string; finalUrl: string } | { ok: false; error: string }

export type GuardedGet = (url: string, o: GetOptions, signal: AbortSignal) => Promise<GetOutcome>

type Options = { userAgent: string; resolve?: Resolver; timeoutMs?: number; relax?: Relax }

/**
 * One GET of any allowed file type (stylesheet, image) through the same guard as page reading: http(s) on
 * standard ports, private-address block, up to 3 redirects each re-checked, robots.txt per host (spec 011).
 * Used by spec 012 to read a site's stylesheets and icons.
 */
export function createGuardedGet(options: Options): GuardedGet {
  const { userAgent, relax } = options
  const resolve: Resolver = options.resolve ?? ((host) => lookup(host, { all: true }))
  const timeoutMs = options.timeoutMs ?? 15_000
  const robots = createRobots({
    userAgent: userAgent.split('/')[0] ?? userAgent,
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
              maxBytes: 512 * 1024,
              timeoutMs: 5_000,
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
  return async (raw, o, signal) => {
    if (signal.aborted) return { ok: false, error: 'Cancelled' }
    const got = await followGuarded<{ body: Buffer; contentType: string }>(raw, {
      resolve,
      relax,
      hop: async (url, at): Promise<Hop<{ body: Buffer; contentType: string }>> => {
        const allowed = await robots.check(url, signal)
        if (!allowed.ok) return { kind: 'fail', error: allowed.error }
        const r = await httpGet(url, at, {
          userAgent,
          accept: o.accept,
          maxBytes: o.maxBytes,
          timeoutMs,
          signal,
        })
        if ('error' in r) return { kind: 'fail', error: r.error }
        if (r.location && r.status >= 300) return { kind: 'redirect', location: r.location }
        if (r.status < 200 || r.status >= 300)
          return { kind: 'fail', error: `The site answered with status ${r.status}.` }
        if (!o.types.test(r.contentType))
          return { kind: 'fail', error: 'The file is not of the expected type.' }
        return {
          kind: 'done',
          value: { body: r.body.subarray(0, o.maxBytes), contentType: r.contentType },
        }
      },
    })
    return got.ok ? { ok: true, ...got.value, finalUrl: got.finalUrl } : got
  }
}
