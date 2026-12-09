import { createServer } from 'node:http'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { createGuardedGet } from './guarded-get'

let server: Server | undefined
afterEach(() => void server?.close())

async function serve(
  routes: Record<string, { type: string; body: string | Buffer; status?: number }>,
) {
  const seen: string[] = []
  server = createServer((req, res) => {
    seen.push(req.url ?? '')
    const r = routes[req.url ?? ''] ?? { type: 'text/plain', body: 'no', status: 404 }
    res.writeHead(r.status ?? 200, { 'content-type': r.type })
    res.end(r.body)
  })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return { seen, base: `http://127.0.0.1:${(server.address() as AddressInfo).port}` }
}

const open = new AbortController().signal
const local = createGuardedGet({
  userAgent: 'Motionwright/9.9',
  relax: { anyPort: true, allowPrivate: true },
})
const css = { accept: 'text/css', maxBytes: 1000, types: /^text\/css/i }

describe('guarded get for site files', () => {
  it('reads a file of the wanted type and reports its final address', async () => {
    const { base } = await serve({ '/a.css': { type: 'text/css', body: 'a{color:red}' } })
    const out = await local(`${base}/a.css`, css, open)
    expect(out).toMatchObject({ ok: true, finalUrl: `${base}/a.css` })
    if (out.ok) expect(out.body.toString()).toBe('a{color:red}')
  })
  it('refuses another content type and a missing file', async () => {
    const { base } = await serve({ '/a.css': { type: 'text/html', body: '<p>' } })
    expect((await local(`${base}/a.css`, css, open)).ok).toBe(false)
    expect((await local(`${base}/missing.css`, css, open)).ok).toBe(false)
  })
  it('cuts the body at the byte limit', async () => {
    const { base } = await serve({ '/big.css': { type: 'text/css', body: 'x'.repeat(5000) } })
    const out = await local(`${base}/big.css`, css, open)
    expect(out.ok && out.body.length).toBe(1000)
  })
  it('obeys robots.txt, and asks for it once per host', async () => {
    const { base, seen } = await serve({
      '/robots.txt': { type: 'text/plain', body: 'User-agent: *\nDisallow: /private' },
      '/private/a.css': { type: 'text/css', body: 'a{}' },
      '/ok.css': { type: 'text/css', body: 'a{}' },
    })
    expect((await local(`${base}/private/a.css`, css, open)).ok).toBe(false)
    expect((await local(`${base}/ok.css`, css, open)).ok).toBe(true)
    expect(seen.filter((u) => u === '/robots.txt').length).toBe(1)
  })
  it('refuses a private address in the real configuration', async () => {
    const strict = createGuardedGet({ userAgent: 'Motionwright/9.9' })
    const out = await strict('http://127.0.0.1/a.css', css, open)
    expect(out.ok).toBe(false)
  })
})
