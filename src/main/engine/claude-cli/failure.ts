import { tmpdir } from 'node:os'
import type { EngineEvent } from '@shared/engine'
import { failureOf } from './failure-kind'

export type EngineError = Extract<EngineEvent, { type: 'error' }>

/**
 * Maps the CLI's error text onto an error the harness can act on (spec 047 AC-7):
 * "No conversation found" → `session-lost`; usage/rate limit → `limit` with a plain message;
 * not logged in / authentication / invalid API key → `not-ready`; anything else → `failed`.
 */
export const classifyFailure = (message: string, now: number = Date.now()): EngineError => {
  const failure = failureOf(message, now)
  const temporary = failure ? { failure } : {}
  if (/no conversation found/i.test(message))
    return { type: 'error', message, code: 'session-lost' }
  if (/rate.?limit|overloaded|too many requests/i.test(message) && !/usage limit/i.test(message))
    return {
      type: 'error',
      message: 'Claude is busy at the moment (rate limit).',
      code: 'limit',
      ...temporary,
    }
  if (/usage limit|limit reached|limit will reset/i.test(message))
    return {
      type: 'error',
      message: 'You have reached your Claude usage limit. Try again later.',
      code: 'limit',
      ...temporary,
    }
  if (/not logged in|please run .*login|authenticat|invalid api key/i.test(message))
    return {
      type: 'error',
      message: 'Claude is not signed in. Open Setup to sign in.',
      code: 'not-ready',
    }
  return {
    type: 'error',
    message: message || 'Claude stopped without an answer.',
    code: 'failed',
    ...temporary,
  }
}

/**
 * Replaces the home folder with `~`, e-mail addresses with `<email>`, bearer values and long hex strings
 * (turn tokens) with `<secret>`, and the temp folder with `<tmp>` before text reaches the UI.
 */
export const redact = (text: string, home: string, tmp: string = tmpdir()): string => {
  const noHome = home ? text.split(home).join('~') : text
  const noTmp = tmp.length > 1 ? noHome.split(tmp).join('<tmp>') : noHome
  return noTmp
    .replace(/Bearer\s+\S+/gi, 'Bearer <secret>')
    .replace(/\b[0-9a-f]{32,}\b/gi, '<secret>')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>')
}
