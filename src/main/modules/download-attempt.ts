// Adapted from Orca src/main/speech/speech-model-http-download.ts (MIT, © 2026 Lovecast Inc.).
import { createWriteStream } from 'node:fs'
import { rm } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { DOWNLOAD_IDLE_TIMEOUT_MS, parseContentRange, parseRetryAfterMs } from './download-retry'
import type { HttpStatusError } from './transient-error'

export type AttemptOptions = {
  url: string
  part: string
  /** Bytes already in `part`; the request resumes there. */
  offset: number
  expectedSize?: number
  signal?: AbortSignal
  onProgress?: (doneBytes: number, totalBytes: number) => void
}

const fail = (message: string, retryable: boolean): HttpStatusError =>
  Object.assign(new Error(message), { retryable })

/** One GET from the canonical URL, appending to `part`. Resolves when the body ends; the caller judges completeness. */
export async function attemptDownload(o: AttemptOptions): Promise<void> {
  const ctrl = new AbortController()
  const onAbort = (): void => ctrl.abort(o.signal?.reason)
  if (o.signal?.aborted) onAbort()
  else o.signal?.addEventListener('abort', onAbort, { once: true })
  let stalled = false
  let idle: ReturnType<typeof setTimeout> | undefined
  const arm = (): void => {
    clearTimeout(idle)
    idle = setTimeout(() => {
      stalled = true
      ctrl.abort(new Error('Download stalled without network activity'))
    }, DOWNLOAD_IDLE_TIMEOUT_MS)
  }
  try {
    arm()
    const res = await fetch(o.url, {
      headers: o.offset > 0 ? { range: `bytes=${o.offset}-` } : {},
      signal: ctrl.signal,
    })
    const range = parseContentRange(res.headers.get('content-range'))
    const resumed = res.status === 206 && range?.start === o.offset
    if (res.status === 206 && !resumed) {
      await rm(o.part, { force: true }) // an unverified range could corrupt the file
      await res.body?.cancel()
      throw fail(`Invalid Content-Range for resume at byte ${o.offset}`, true)
    }
    if (res.status !== 200 && !resumed) {
      await res.body?.cancel()
      // Without a known size, 416 on a partial means the partial was already whole.
      if (res.status === 416 && o.offset > 0 && o.expectedSize === undefined) return
      if (res.status === 416) await rm(o.part, { force: true })
      throw Object.assign(new Error(`Download failed: HTTP ${res.status}`), {
        httpStatusCode: res.status,
        retryAfterMs: parseRetryAfterMs(res.headers.get('retry-after')),
      })
    }
    if (!res.body) throw fail('Download failed: empty response', true)
    const base = resumed ? o.offset : 0
    const length = Number(res.headers.get('content-length') ?? 0)
    const total = o.expectedSize ?? range?.totalBytes ?? base + length
    if (o.expectedSize !== undefined && base + length > o.expectedSize) {
      await res.body.cancel()
      throw fail(`Download exceeded its expected size of ${o.expectedSize} bytes`, false)
    }
    let done = base
    const body = Readable.fromWeb(res.body)
    body.on('data', (chunk: Buffer) => {
      arm()
      done += chunk.length
      o.onProgress?.(done, total)
      if (o.expectedSize !== undefined && done > o.expectedSize) {
        body.destroy(fail(`Download exceeded its expected size of ${o.expectedSize} bytes`, false))
      }
    })
    await pipeline(body, createWriteStream(o.part, { flags: resumed ? 'a' : 'w' }))
  } catch (err) {
    if (stalled && !o.signal?.aborted) throw fail('Download stalled without network activity', true)
    throw err
  } finally {
    clearTimeout(idle)
    o.signal?.removeEventListener('abort', onAbort)
  }
}
