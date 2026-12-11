import type { EngineFailure } from '@shared/engine'

const OFFLINE =
  /ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ENETUNREACH|ENETDOWN|EHOSTUNREACH|getaddrinfo|network is unreachable|unable to connect|no internet|fetch failed|ERR_INTERNET_DISCONNECTED/i
const USAGE_LIMIT =
  /usage limit|plan limit|limit reached|limit will reset|out of (extra )?usage|5-hour limit|weekly limit/i
const TRANSIENT =
  /overloaded|rate.?limit|too many requests|\b(429|500|502|503|504|529)\b|internal server error|bad gateway|service unavailable|ECONNRESET|ETIMEDOUT|socket hang up|EPIPE|timed out|exited with code|without an answer|SIGKILL|SIGTERM|terminated unexpectedly/i
/** Never retried, even when the text also looks temporary (sign-in, bad input, missing engine). */
const PERMANENT =
  /not logged in|please run .*login|authenticat|invalid api key|invalid_request|invalid request|not installed|ENOENT|permission denied|credit balance/i

const HOUR_MS = 60 * 60 * 1000
const iso = (ms: number): string => new Date(ms).toISOString()

/** "...limit reached|1749229200": the CLI's epoch seconds. */
const epochReset = (text: string): number | undefined => {
  const m = /\|\s*(\d{9,11})\b/.exec(text)
  return m?.[1] ? Number(m[1]) * 1000 : undefined
}

/** "resets 3pm", "resets at 3:30 PM (Europe/Berlin)": the next such local time after `now`. */
const clockReset = (text: string, now: number): number | undefined => {
  const m = /resets?(?: at)?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i.exec(text)
  if (!m?.[1]) return undefined
  let hour = Number(m[1])
  const suffix = m[3]?.toLowerCase()
  if (suffix === 'pm' && hour < 12) hour += 12
  if (suffix === 'am' && hour === 12) hour = 0
  if (hour > 23) return undefined
  const at = new Date(now)
  at.setHours(hour, Number(m[2] ?? 0), 0, 0)
  return at.getTime() <= now ? at.getTime() + 24 * HOUR_MS : at.getTime()
}

/** "try again in 2 hours / 45 minutes". */
const relativeReset = (text: string, now: number): number | undefined => {
  const m = /in\s+(\d+)\s*(hour|hr|minute|min)/i.exec(text)
  if (!m?.[1] || !m[2]) return undefined
  return now + Number(m[1]) * (/^h/i.test(m[2]) ? HOUR_MS : 60_000)
}

/**
 * Sorts a Claude CLI failure line into a temporary kind (spec 054 AC-16, AC-16c) or nothing (not
 * temporary: sign-in, invalid input, engine missing, anything unknown). A usage limit carries the reset time
 * the CLI reported, when it reported one in the future.
 */
export function failureOf(message: string, now: number = Date.now()): EngineFailure | undefined {
  if (PERMANENT.test(message)) return undefined
  if (USAGE_LIMIT.test(message)) {
    const reset = epochReset(message) ?? clockReset(message, now) ?? relativeReset(message, now)
    return reset !== undefined && reset > now
      ? { kind: 'usage-limit', resetAt: iso(reset) }
      : { kind: 'usage-limit' }
  }
  if (OFFLINE.test(message)) return { kind: 'offline' }
  if (TRANSIENT.test(message)) return { kind: 'transient' }
  return undefined
}
