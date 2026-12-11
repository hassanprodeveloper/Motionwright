import { createHash } from 'node:crypto'
import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadFile } from './download'
import { parseContentRange, parseRetryAfterMs } from './download-retry'
import { isRetryableDownloadError } from './transient-error'

const body = Buffer.from('0123456789'.repeat(100))
const sha = createHash('sha256').update(body).digest('hex')
let dir: string
let dest: string
const calls: (string | undefined)[] = []
type Step = (init: RequestInit) => Response | Promise<Response>
let steps: Step[]

const bytes = (b: Buffer, init: ResponseInit): Response => new Response(new Uint8Array(b), init)
const full: Step = () =>
  bytes(body, { status: 200, headers: { 'content-length': `${body.length}` } })
const rangeFrom =
  (start: number): Step =>
  () =>
    bytes(body.subarray(start), {
      status: 206,
      headers: {
        'content-length': `${body.length - start}`,
        'content-range': `bytes ${start}-${body.length - 1}/${body.length}`,
      },
    })
const reset = (): Error =>
  new TypeError('fetch failed', { cause: Object.assign(new Error('x'), { code: 'ECONNRESET' }) })

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-dlr-'))
  dest = join(dir, 'f.bin')
  calls.length = 0
  steps = []
  vi.stubGlobal('fetch', (_url: string, init: RequestInit) => {
    calls.push((init.headers as Record<string, string> | undefined)?.range)
    const step = steps.shift()
    if (!step) throw new Error('unexpected request')
    return Promise.resolve(step(init))
  })
})
const fakeTimers = (): void => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
}
/** Advances fake time in small steps while real file I/O settles between steps. */
async function drive<T>(p: Promise<T>, maxMs = 200_000, stepMs = 500): Promise<T> {
  let finished = false
  void p.then(
    () => (finished = true),
    () => (finished = true),
  )
  for (let t = 0; t < maxMs && !finished; t += stepMs) {
    await new Promise((r) => setImmediate(r))
    await vi.advanceTimersByTimeAsync(stepMs)
  }
  return p
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('helpers', () => {
  it('parses Content-Range and Retry-After', () => {
    expect(parseContentRange('bytes 5-9/10')).toEqual({ start: 5, end: 9, totalBytes: 10 })
    expect(parseContentRange('bytes 5-4/10')).toBeNull()
    expect(parseRetryAfterMs('7')).toBe(7000)
    expect(parseRetryAfterMs('soon')).toBeUndefined()
  })
  it('classifies errors through the cause chain', () => {
    expect(isRetryableDownloadError(reset())).toBe(true)
    expect(isRetryableDownloadError(new Error('nope'))).toBe(false)
    expect(isRetryableDownloadError(Object.assign(new Error('x'), { httpStatusCode: 404 }))).toBe(
      false,
    )
  })
})

describe('downloadFile retries', () => {
  it('retries after ECONNRESET and resumes with Range from the part size', async () => {
    fakeTimers()
    await writeFile(dest + '.part', body.subarray(0, 300))
    steps = [
      () => {
        throw reset()
      },
      rangeFrom(300),
    ]
    const p = downloadFile({ url: 'https://x/f', dest, sha256: sha, expectedSize: body.length })
    await drive(p)
    expect(calls).toEqual(['bytes=300-', 'bytes=300-'])
    expect((await readFile(dest)).equals(body)).toBe(true)
  })

  it('honours Retry-After on 429', async () => {
    fakeTimers()
    steps = [() => new Response('', { status: 429, headers: { 'retry-after': '5' } }), full]
    const t0 = Date.now()
    await drive(downloadFile({ url: 'https://x/f', dest, sha256: sha }))
    expect(calls).toHaveLength(2)
    expect(Date.now() - t0).toBeGreaterThanOrEqual(5000)
  })

  it('gives up when Retry-After exceeds the cap', async () => {
    steps = [() => new Response('', { status: 503, headers: { 'retry-after': '9999' } })]
    await expect(downloadFile({ url: 'https://x/f', dest, sha256: sha })).rejects.toThrow(
      /retry after/,
    )
  })

  it('does not retry a 404', async () => {
    steps = [() => new Response('', { status: 404 })]
    await expect(downloadFile({ url: 'https://x/f', dest, sha256: sha })).rejects.toThrow(/404/)
    expect(calls).toHaveLength(1)
  })

  it('stops after repeated attempts without progress', async () => {
    fakeTimers()
    steps = Array.from({ length: 6 }, () => () => {
      throw reset()
    })
    const p = downloadFile({ url: 'https://x/f', dest, sha256: sha }).catch((e: Error) => e)
    expect(((await drive(p)) as Error).message).toMatch(/interrupted/)
    expect(calls).toHaveLength(4)
  })

  it('aborts a stalled attempt after the idle timeout and retries', async () => {
    fakeTimers()
    steps = [
      (init) =>
        new Response(
          new ReadableStream({
            start(c) {
              init.signal?.addEventListener('abort', () => c.error(init.signal?.reason))
            },
          }),
          { status: 200, headers: { 'content-length': `${body.length}` } },
        ),
      full,
    ]
    const p = downloadFile({ url: 'https://x/f', dest, sha256: sha, expectedSize: body.length })
    await drive(p)
    expect(calls).toHaveLength(2)
  })
})

describe('downloadFile response checks', () => {
  it('treats a 206 with the wrong Content-Range as retryable and drops the part', async () => {
    fakeTimers()
    await writeFile(dest + '.part', body.subarray(0, 300))
    steps = [
      () =>
        bytes(body.subarray(300), {
          status: 206,
          headers: { 'content-range': `bytes 0-${body.length - 301}/${body.length}` },
        }),
      full,
    ]
    const p = downloadFile({ url: 'https://x/f', dest, sha256: sha, expectedSize: body.length })
    await drive(p)
    expect(calls).toEqual(['bytes=300-', undefined])
  })

  it('restarts at zero when the server answers 200 to a Range request', async () => {
    await writeFile(dest + '.part', body.subarray(0, 300))
    steps = [full]
    await downloadFile({ url: 'https://x/f', dest, sha256: sha })
    expect((await readFile(dest)).equals(body)).toBe(true)
  })

  it('fails without retrying when the response is bigger than expected', async () => {
    steps = [full]
    await expect(
      downloadFile({ url: 'https://x/f', dest, sha256: sha, expectedSize: body.length - 1 }),
    ).rejects.toThrow(/exceeded/)
    expect(calls).toHaveLength(1)
  })

  it('skips the request when the part already has the expected size', async () => {
    await writeFile(dest + '.part', body)
    await downloadFile({ url: 'https://x/f', dest, sha256: sha, expectedSize: body.length })
    expect(calls).toHaveLength(0)
    expect((await readFile(dest)).equals(body)).toBe(true)
  })

  it('keeps the part when cancelled mid-download', async () => {
    const ctrl = new AbortController()
    await writeFile(dest + '.part', body.subarray(0, 300))
    steps = [
      () => {
        ctrl.abort()
        throw new DOMException('aborted', 'AbortError')
      },
    ]
    await expect(
      downloadFile({ url: 'https://x/f', dest, sha256: sha, signal: ctrl.signal }),
    ).rejects.toThrow()
    expect((await stat(dest + '.part')).size).toBe(300)
    expect(calls).toHaveLength(1)
  })

  it('deletes the part on a checksum mismatch', async () => {
    steps = [full]
    await expect(
      downloadFile({ url: 'https://x/f', dest, sha256: 'a'.repeat(64) }),
    ).rejects.toThrow(/checksum/i)
    await expect(stat(dest + '.part')).rejects.toThrow()
  })
})
