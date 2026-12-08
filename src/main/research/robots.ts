import robotsParser from 'robots-parser'

/** What the adapter returns for `<origin>/robots.txt`: a status and body, or an error text. */
export type RobotsFetch = (
  url: string,
  signal?: AbortSignal,
) => Promise<{ status: number; body: string } | { error: string }>

export type RobotsCheck = { ok: true } | { ok: false; error: string }

type Rules = { isAllowed: (url: string) => boolean } | 'refuse'

/**
 * robots.txt rules per host (spec 011). A missing file (any 4xx) means allowed; a server error or a failed
 * request means refused. Matching is done by `robots-parser`; each host is read once per instance.
 */
export function createRobots({
  userAgent,
  fetchRobots,
}: {
  userAgent: string
  fetchRobots: RobotsFetch
}) {
  const hosts = new Map<string, Promise<Rules>>()

  const load = async (origin: string, signal?: AbortSignal): Promise<Rules> => {
    const url = `${origin}/robots.txt`
    const got = await fetchRobots(url, signal)
    if ('error' in got) return 'refuse'
    if (got.status >= 500) return 'refuse'
    if (got.status >= 400) return { isAllowed: () => true }
    const parsed = robotsParser(url, got.body)
    return { isAllowed: (target) => parsed.isAllowed(target, userAgent) !== false }
  }

  return {
    check: async (url: URL, signal?: AbortSignal): Promise<RobotsCheck> => {
      const pending = hosts.get(url.origin) ?? load(url.origin, signal)
      hosts.set(url.origin, pending)
      const rules = await pending
      if (rules === 'refuse' && signal?.aborted) hosts.delete(url.origin) // a cancel is not the site's answer
      if (rules === 'refuse')
        return {
          ok: false,
          error: 'The site’s robots.txt could not be read, so the page is not read.',
        }
      return rules.isAllowed(url.href)
        ? { ok: true }
        : { ok: false, error: 'The site asks automated tools not to read that page (robots.txt).' }
    },
  }
}
