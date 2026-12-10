import type { EngineEvent } from '@shared/engine'

export type EngineError = Extract<EngineEvent, { type: 'error' }>

/**
 * Maps the CLI's error text onto an error the harness can act on (spec 047 AC-7):
 * "No conversation found" → `session-lost`; usage/rate limit → `limit` with a plain message;
 * not logged in / authentication / invalid API key → `not-ready`; anything else → `failed`.
 */
export const classifyFailure = (message: string): EngineError => {
  if (/no conversation found/i.test(message))
    return { type: 'error', message, code: 'session-lost' }
  if (/usage limit|rate limit|limit reached|limit will reset/i.test(message))
    return {
      type: 'error',
      message: 'You have reached your Claude usage limit. Try again later.',
      code: 'limit',
    }
  if (/not logged in|please run .*login|authenticat|invalid api key/i.test(message))
    return {
      type: 'error',
      message: 'Claude is not signed in. Open Setup to sign in.',
      code: 'not-ready',
    }
  return { type: 'error', message: message || 'Claude stopped without an answer.', code: 'failed' }
}

/** Replaces the home folder with `~` and e-mail addresses with `<email>` before text reaches the UI. */
export const redact = (text: string, home: string): string =>
  (home ? text.split(home).join('~') : text).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>')
