import { createServer } from 'node:http'
import type { IncomingHttpHeaders, Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { runPageFetcherContract } from './contract-suite'
import { createHttpPageFetcher } from './http-page-fetcher'

const PAGE = `<html><head><title>Local page</title></head><body><article><h1>Hello</h1><p>${'Readable words for a reader. '.repeat(20)}</p></article></body></html>`

type Seen = { url: string; headers: IncomingHttpHeaders }
let server: Server | undefined
afterEach(() => void server?.close())

async function serve(
  handler: (
    url: string,
    headers: IncomingHttpHeaders,
  ) => {
    status?: number
    type?: string
    body?: string
    headers?: Record<string, string>
    hang?: boolean
  },
) {
  const seen: Seen[] = []
  server = createServer((req, res) => {
    seen.push({ url: req.url ?? '', headers: req.headers })
    const r = handler(req.url ?? '', req.headers)
    if (r.hang) return
    res.writeHead(r.status ?? 200, { 'content-type': r.type ?? 'text/html', ...r.headers })
    res.end(r.body ?? PAGE)
  })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  return { seen, base }
}

const relax = { anyPort: true, allowPrivate: true }
const open = new AbortController().signal
const local = (opts: { pageTimeoutMs?: number } = {}) =>
  createHttpPageFetcher({ userAgent: 'Motionwright/9.9', relax, ...opts })
const ROBOTS = '/robots.txt'
const ok = { body: 'User-agent: *\nDisallow: /private' }

describe('HttpPageFetcher', () => {
  it('reads a page as title and Markdown, honestly and without cookies or referer', async () => {
    const { seen, base } = await serve((u) => (u === ROBOTS ? ok : {}))
    const out = await local().fetch(`${base}/page`, open)
    expect(out).toMatchObject({ ok: true, title: 'Local page' })
    if (out.ok) expect(out.markdown).toContain('Readable words')
    const page = seen.find((s) => s.url === '/page')
    expect(page?.headers['user-agent']).toBe('Motionwright/9.9')
    expect(page?.headers['cookie']).toBeUndefined()
    expect(page?.headers['referer']).toBeUndefined()
  })
  it('does not ask for a page robots.txt disallows', async () => {
    const { seen, base } = await serve((u) => (u === ROBOTS ? ok : {}))
    const out = await local().fetch(`${base}/private/x`, open)
    expect(out.ok).toBe(false)
    expect(seen.map((s) => s.url)).toEqual([ROBOTS])
  })
  it('refuses when robots.txt answers with a server error', async () => {
    const { base } = await serve((u) => (u === ROBOTS ? { status: 503 } : {}))
    expect((await local().fetch(`${base}/page`, open)).ok).toBe(false)
  })
  it('allows a page when robots.txt is missing', async () => {
    const { base } = await serve((u) => (u === ROBOTS ? { status: 404 } : {}))
    expect((await local().fetch(`${base}/page`, open)).ok).toBe(true)
  })
  it('refuses content that is not html', async () => {
    const { base } = await serve((u) =>
      u === ROBOTS ? { status: 404 } : { type: 'application/pdf', body: '%PDF' },
    )
    const out = await local().fetch(`${base}/a.pdf`, open)
    expect(out).toMatchObject({ ok: false })
  })
  it('stops reading at 2 MiB', async () => {
    const big = `<html><head><title>Big</title></head><body><article><p>${'word '.repeat(1_000_000)}</p></article></body></html>`
    const { base } = await serve((u) => (u === ROBOTS ? { status: 404 } : { body: big }))
    const out = await local().fetch(`${base}/big`, open)
    expect(out.ok).toBe(true)
  })
  it('follows a redirect and reports a failing status', async () => {
    const { base } = await serve((u) =>
      u === ROBOTS
        ? { status: 404 }
        : u === '/old'
          ? { status: 302, headers: { location: '/page' } }
          : u === '/gone'
            ? { status: 404, body: 'no' }
            : {},
    )
    expect((await local().fetch(`${base}/old`, open)).ok).toBe(true)
    expect((await local().fetch(`${base}/gone`, open)).ok).toBe(false)
  })
  it('gives up on a page that never answers', async () => {
    const { base } = await serve((u) => (u === ROBOTS ? { status: 404 } : { hang: true }))
    const out = await local({ pageTimeoutMs: 150 }).fetch(`${base}/slow`, open)
    expect(out).toMatchObject({ ok: false })
  })
  it('connects to the checked address, not to a second lookup of the name', async () => {
    const { seen, base } = await serve((u) => (u === ROBOTS ? { status: 404 } : {}))
    const port = base.split(':')[2]
    const resolve = async () => [{ address: '127.0.0.1', family: 4 }]
    const f = createHttpPageFetcher({ userAgent: 'Motionwright/9.9', relax, resolve })
    const out = await f.fetch(`http://pinned.invalid:${port}/page`, open)
    expect(out.ok).toBe(true)
    expect(seen.map((x) => x.url)).toEqual([ROBOTS, '/page'])
    expect(seen[1]?.headers.host).toBe(`pinned.invalid:${port}`)
  })
  it('refuses a local address when the guard is not relaxed, and sends no request', async () => {
    const { seen, base } = await serve(() => ({}))
    const out = await createHttpPageFetcher({ userAgent: 'x' }).fetch(`${base}/page`, open)
    expect(out.ok).toBe(false)
    expect(seen).toHaveLength(0)
  })
})

runPageFetcherContract('HttpPageFetcher', {
  normal: () => {
    const f = local()
    return {
      fetch: async (_url, signal) => {
        const { base } = await serve((u) => (u === ROBOTS ? { status: 404 } : {}))
        return f.fetch(`${base}/page`, signal)
      },
    }
  },
  hanging: () => {
    const f = local()
    return {
      fetch: async (_url, signal) => {
        const { base } = await serve((u) => (u === ROBOTS ? { status: 404 } : { hang: true }))
        return f.fetch(`${base}/page`, signal)
      },
    }
  },
})
