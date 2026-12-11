// Adapted from Orca src/main/speech/speech-model-download-response.ts and src/shared/concurrency/abort-aware-delay.ts (MIT, © 2026 Lovecast Inc.).

export type ContentRange = { start: number; end: number; totalBytes?: number }

export const DOWNLOAD_IDLE_TIMEOUT_MS = 120_000
// Range-resume tolerates proxies that cut long CDN transfers.
export const DOWNLOAD_RETRY_DELAYS_MS = [1_000, 2_000, 4_000]
// Consecutive attempts without a new byte; progressing retries stay under the request ceiling.
export const MAX_NO_PROGRESS_ATTEMPTS = DOWNLOAD_RETRY_DELAYS_MS.length + 1
// Bounds tiny segments absolutely (~1GB at ~256KB per range).
export const MAX_TOTAL_DOWNLOAD_REQUESTS = 4_096
// Longer Retry-After windows are surfaced for a manual retry instead of stalling.
export const MAX_RETRY_AFTER_MS = 120_000

export function parseContentRange(value: string | null): ContentRange | null {
  const match = value?.trim().match(/^bytes\s+(\d+)-(\d+)\/(\d+|\*)$/i)
  if (!match) return null
  const start = Number.parseInt(match[1] ?? '', 10)
  const end = Number.parseInt(match[2] ?? '', 10)
  const total = match[3] === '*' ? undefined : Number.parseInt(match[3] ?? '', 10)
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end < start) return null
  if (total !== undefined && (!Number.isSafeInteger(total) || total <= end)) return null
  return { start, end, totalBytes: total }
}

export function parseRetryAfterMs(value: string | null): number | undefined {
  const header = value?.trim()
  if (!header) return undefined
  if (/^\d+$/.test(header)) {
    const ms = Number.parseInt(header, 10) * 1_000
    return Number.isSafeInteger(ms) ? ms : undefined
  }
  const at = Date.parse(header)
  return Number.isNaN(at) ? undefined : Math.max(0, at - Date.now())
}

export function describeInterruptedDownload(
  cause: unknown,
  receivedBytes: number,
  totalBytes: number,
  attempts: number,
): Error {
  const why = cause instanceof Error ? cause.message : String(cause)
  const received =
    totalBytes > 0
      ? `${Math.min(99, Math.floor((receivedBytes / totalBytes) * 100))}% (${receivedBytes} of ${totalBytes} bytes)`
      : `${receivedBytes} bytes`
  return new Error(`Download interrupted at ${received} after ${attempts} attempts: ${why}`)
}

/** Resolves after `ms`, or at once when the signal aborts. */
export function delayUnlessAborted(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.resolve()
  return new Promise((resolve) => {
    const onAbort = (): void => {
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}
