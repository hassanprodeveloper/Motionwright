import http from 'node:http'
import https from 'node:https'
import { createGunzip } from 'node:zlib'
import type { Transport } from './live-fetcher'

const TIMEOUT_MS = 15_000

/**
 * One GET with Node's own http(s), connecting to the address the guard already checked (a second lookup
 * cannot change it). No cookies, no referer, no redirects: the caller follows them by hand (spec 011).
 */
export const createNodeTransport = (userAgent: string): Transport => {
  return (url, at, o) =>
    new Promise((resolve) => {
      const signal = AbortSignal.any([o.signal, AbortSignal.timeout(TIMEOUT_MS)])
      const secure = url.protocol === 'https:'
      const why = (): string =>
        o.signal.aborted ? 'Cancelled' : 'The site took too long to answer.'
      const req = (secure ? https : http).request(
        {
          hostname: url.hostname.replace(/^\[|\]$/g, ''),
          port: url.port || (secure ? 443 : 80),
          path: `${url.pathname}${url.search}`,
          method: 'GET',
          agent: false,
          signal,
          // Node asks for every address when `all` is set; answer in the shape it asks for.
          lookup: (_host, opts, cb) =>
            opts.all
              ? cb(null, [{ address: at.address, family: at.family }])
              : cb(null, at.address, at.family),
          headers: { 'user-agent': userAgent, accept: o.accept, 'accept-encoding': 'gzip' },
        },
        (res) => {
          const status = res.statusCode ?? 0
          const contentType = String(res.headers['content-type'] ?? '')
          const location = res.headers.location
          if (status >= 300 && status < 400) {
            res.resume()
            return resolve({
              status,
              contentType,
              ...(location ? { location } : {}),
              body: Buffer.alloc(0),
            })
          }
          const encoding = String(res.headers['content-encoding'] ?? 'identity').toLowerCase()
          if (encoding !== 'identity' && encoding !== 'gzip') {
            res.destroy()
            return resolve({ error: 'The site answered in a format that is not supported.' })
          }
          const source = encoding === 'gzip' ? res.pipe(createGunzip()) : res
          const chunks: Buffer[] = []
          let size = 0
          const finish = (): void => resolve({ status, contentType, body: Buffer.concat(chunks) })
          source.on('data', (chunk: Buffer) => {
            chunks.push(chunk)
            size += chunk.length
            if (size >= o.maxBytes) {
              res.destroy()
              finish()
            }
          })
          source.on('end', finish)
          source.on('error', () => (signal.aborted ? resolve({ error: why() }) : finish()))
          res.on('error', () => (signal.aborted ? resolve({ error: why() }) : finish()))
        },
      )
      req.on('error', () =>
        resolve({ error: signal.aborted ? why() : 'The site could not be reached.' }),
      )
      req.end()
    })
}
