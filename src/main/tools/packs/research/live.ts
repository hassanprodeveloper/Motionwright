import { lookup } from 'node:dns/promises'
import { createClaudeSearcher } from './claude-searcher'
import { createPageFetcher } from './live-fetcher'
import type { PageFetcher, Searcher } from './ports'
import { createNodeTransport } from './transport'

/**
 * The real research ports (spec 052 Phase 2): the user's own Claude CLI for search, Node http(s) with the
 * checked address for pages. A fresh page fetcher per read, so robots.txt is read again each time.
 */
export function createLiveResearch(o: {
  claudePath: () => Promise<string | undefined>
  env: () => NodeJS.ProcessEnv
  appVersion: string
}): { searcher: Searcher; fetcher: PageFetcher } {
  const userAgent = `Motionwright/${o.appVersion}`
  return {
    searcher: createClaudeSearcher({ claudePath: o.claudePath, env: o.env }),
    fetcher: {
      fetch: (url, signal) =>
        createPageFetcher({
          userAgent,
          resolve: (host) => lookup(host, { all: true }),
          transport: createNodeTransport(userAgent),
        }).fetch(url, signal),
    },
  }
}
