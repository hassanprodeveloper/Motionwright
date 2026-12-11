// Adapted from Orca src/main/network/transient-download-error.ts (MIT, © 2026 Lovecast Inc.).

export type HttpStatusError = Error & {
  httpStatusCode?: number
  retryAfterMs?: number
  retryable?: boolean
}

const RETRYABLE_NET_ERROR =
  /net::ERR_(CONTENT_LENGTH_MISMATCH|INCOMPLETE_CHUNKED_ENCODING|CONNECTION_(RESET|CLOSED|ABORTED|REFUSED|TIMED_OUT)|EMPTY_RESPONSE|NETWORK_CHANGED|TIMED_OUT|INTERNET_DISCONNECTED|ADDRESS_UNREACHABLE|NAME_NOT_RESOLVED|SOCKET_NOT_CONNECTED|HTTP2_PROTOCOL_ERROR|QUIC_PROTOCOL_ERROR)\b/
// Node reports mid-body aborts by code; Chromium uses net::ERR_* messages.
const RETRYABLE_NODE_ERROR_CODES = new Set([
  'ECONNRESET',
  'ECONNREFUSED',
  'ECONNABORTED',
  'ETIMEDOUT',
  'EPIPE',
  'ENETDOWN',
  'ENETUNREACH',
  'EHOSTUNREACH',
  'EAI_AGAIN',
  'ENOTFOUND',
  'ERR_STREAM_PREMATURE_CLOSE',
  'UND_ERR_SOCKET',
  'UND_ERR_CONNECT_TIMEOUT',
])
const RETRYABLE_HTTP_STATUSES = new Set([408, 416, 425, 429, 500, 502, 503, 504])
const MAX_CHAIN_DEPTH = 6

/** Walks `error` and its causes until `pick` decides (returns non-undefined). */
function findInErrorChain<T>(
  error: unknown,
  pick: (error: Error) => T | undefined,
  depth = 0,
): T | undefined {
  if (depth >= MAX_CHAIN_DEPTH || !(error instanceof Error)) return undefined
  const found = pick(error)
  if (found !== undefined) return found
  if (error instanceof AggregateError) {
    for (const inner of error.errors as unknown[]) {
      const nested = findInErrorChain(inner, pick, depth + 1)
      if (nested !== undefined) return nested
    }
  }
  return findInErrorChain(error.cause, pick, depth + 1)
}

function retryDecision(error: HttpStatusError): boolean | undefined {
  if (error.retryable !== undefined) return error.retryable
  if (error.httpStatusCode !== undefined) return RETRYABLE_HTTP_STATUSES.has(error.httpStatusCode)
  const code = 'code' in error && typeof error.code === 'string' ? error.code : null
  const transient =
    RETRYABLE_NET_ERROR.test(error.message) ||
    error.message.includes('without network activity') ||
    (code !== null && RETRYABLE_NODE_ERROR_CODES.has(code))
  // Undecided links let the walk continue into the cause (fetch wraps socket errors as `cause`).
  return transient || undefined
}

export function isRetryableDownloadError(error: unknown): boolean {
  return findInErrorChain(error, retryDecision) ?? false
}

/** The Retry-After the server sent, found anywhere in the chain. */
export function retryAfterOf(error: unknown): number | undefined {
  return findInErrorChain(error, (e: HttpStatusError) => e.retryAfterMs)
}
