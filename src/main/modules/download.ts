import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, rename, rm, stat } from 'node:fs/promises'
import { dirname } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { attemptDownload } from './download-attempt'
import {
  DOWNLOAD_RETRY_DELAYS_MS,
  MAX_NO_PROGRESS_ATTEMPTS,
  MAX_RETRY_AFTER_MS,
  MAX_TOTAL_DOWNLOAD_REQUESTS,
  delayUnlessAborted,
  describeInterruptedDownload,
} from './download-retry'
import { isRetryableDownloadError, retryAfterOf } from './transient-error'

export type DownloadOptions = {
  url: string
  dest: string
  sha256: string
  /** Exact byte size when known: enables the oversize check and skips a request for a complete partial. */
  expectedSize?: number
  onProgress?: (doneBytes: number, totalBytes: number) => void
  signal?: AbortSignal
}

const sizeOf = (file: string): Promise<number> =>
  stat(file).then(
    (s) => s.size,
    () => 0,
  )

async function hashFile(file: string): Promise<string> {
  const hash = createHash('sha256')
  await pipeline(createReadStream(file), hash)
  return hash.digest('hex')
}

/**
 * Downloads to `<dest>.part`, resuming with Range requests and retrying transient failures with backoff,
 * then verifies SHA-256 and renames. A cancelled download keeps its partial file; a failed checksum deletes it.
 */
export async function downloadFile(opts: DownloadOptions): Promise<void> {
  const part = `${opts.dest}.part`
  const expected = opts.expectedSize
  await mkdir(dirname(opts.dest), { recursive: true })
  let requests = 0
  let streak = 0
  for (;;) {
    opts.signal?.throwIfAborted()
    requests += 1
    const offset = await sizeOf(part)
    if (offset === expected) break // already whole; SHA-256 stays authoritative
    if (requests > MAX_TOTAL_DOWNLOAD_REQUESTS) {
      throw describeInterruptedDownload(
        new Error('too many requests'),
        offset,
        expected ?? 0,
        requests - 1,
      )
    }
    try {
      // Restart from the canonical URL each time: signed CDN redirects expire.
      await attemptDownload({ ...opts, part, offset })
      const got = await sizeOf(part)
      if (expected === undefined || got === expected) break
      if (got > expected) {
        await rm(part, { force: true })
        throw Object.assign(
          new Error(`Download exceeded its expected size (${got} of ${expected} bytes)`),
          {
            retryable: false,
          },
        )
      }
      if (got > offset) {
        streak = 0
        continue
      }
      throw Object.assign(new Error(`Download ended at ${got} of ${expected} bytes`), {
        retryable: true,
      })
    } catch (err) {
      if (opts.signal?.aborted) throw err
      const got = await sizeOf(part)
      if (got === expected) break
      streak = got > offset ? 0 : streak + 1
      if (!isRetryableDownloadError(err)) throw err
      if (streak >= MAX_NO_PROGRESS_ATTEMPTS) {
        throw describeInterruptedDownload(err, got, expected ?? 0, requests)
      }
      const retryAfter = retryAfterOf(err)
      if (retryAfter !== undefined && retryAfter > MAX_RETRY_AFTER_MS) {
        throw new Error(`Server asked to retry after ${Math.ceil(retryAfter / 1_000)} seconds`, {
          cause: err,
        })
      }
      const table = DOWNLOAD_RETRY_DELAYS_MS
      const backoff = table[Math.min(Math.max(0, streak - 1), table.length - 1)] ?? 1_000
      await delayUnlessAborted(retryAfter ?? backoff, opts.signal)
    }
  }
  await finish(part, opts)
}

async function finish(part: string, opts: DownloadOptions): Promise<void> {
  if ((await hashFile(part)) !== opts.sha256) {
    await rm(part, { force: true })
    throw new Error('Checksum mismatch: the download was corrupted and was deleted')
  }
  await rename(part, opts.dest)
}
