import http from 'node:http'
import https from 'node:https'
import { createGunzip } from 'node:zlib'
import type { Resolved } from './fetch-guard'

export type HttpGetOptions = {
  userAgent: string
  accept: string
  /** Reading stops at this many (decoded) bytes; the body so far is returned. */
  maxBytes: number
  timeoutMs: number
  signal: AbortSignal
}

export type HttpResponse = {
  status: number
  contentType: string
  location?: string
  body: Buffer
}

export type HttpResult = HttpResponse | { error: string }

/**
 * One GET with Node's own http(s), connecting to the address the guard already checked (a second lookup
 * cannot change it). No cookies, no referer, no redirects: the caller follows them by hand (spec 011).
 */
export function httpGet(url: URL, at: Resolved, o: HttpGetOptions): Promise<HttpResult> {
  const signal = AbortSignal.any([o.signal, AbortSignal.timeout(o.timeoutMs)])
  const secure = url.protocol === 'https:'
  const why = (): string => (o.signal.aborted ? 'Cancelled' : 'The site took too long to answer.')
  return new Promise((resolve) => {
    const done = (r: HttpResult): void => resolve(r)
    const req = (secure ? https : http).request(
      {
        hostname: url.hostname.replace(/^\[|\]$/g, ''),
        port: url.port || (secure ? 443 : 80),
        path: `${url.pathname}${url.search}`,
        method: 'GET',
        agent: false,
        signal,
        // Node asks for every address when `all` is set (happy eyeballs); answer in the shape it asks for.
        lookup: (_host, opts, cb) =>
          opts.all
            ? cb(null, [{ address: at.address, family: at.family }])
            : cb(null, at.address, at.family),
        headers: { 'user-agent': o.userAgent, accept: o.accept, 'accept-encoding': 'gzip' },
      },
      (res) => {
        const status = res.statusCode ?? 0
        const contentType = String(res.headers['content-type'] ?? '')
        const location = res.headers.location
        if (status >= 300 && status < 400) {
          res.resume()
          return done({
            status,
            contentType,
            ...(location ? { location } : {}),
            body: Buffer.alloc(0),
          })
        }
        const encoding = String(res.headers['content-encoding'] ?? 'identity').toLowerCase()
        if (encoding !== 'identity' && encoding !== 'gzip') {
          res.destroy()
          return done({ error: 'The site answered in a format that is not supported.' })
        }
        const source = encoding === 'gzip' ? res.pipe(createGunzip()) : res
        const chunks: Buffer[] = []
        let size = 0
        const finish = (): void => done({ status, contentType, body: Buffer.concat(chunks) })
        source.on('data', (chunk: Buffer) => {
          chunks.push(chunk)
          size += chunk.length
          if (size >= o.maxBytes) {
            res.destroy()
            finish()
          }
        })
        source.on('end', finish)
        source.on('error', () => (signal.aborted ? done({ error: why() }) : finish()))
        res.on('error', () => (signal.aborted ? done({ error: why() }) : finish()))
      },
    )
    req.on('error', () =>
      done({ error: signal.aborted ? why() : 'The site could not be reached.' }),
    )
    req.end()
  })
}
