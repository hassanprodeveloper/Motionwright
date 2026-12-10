import type { EngineEvent } from '@shared/engine'
import { notImplemented } from '../../harness/not-implemented'

export type EngineError = Extract<EngineEvent, { type: 'error' }>

/**
 * Maps the CLI's error text onto an error the harness can act on (spec 047 AC-7):
 * "No conversation found" → `session-lost`; usage/rate limit → `limit` with a plain message;
 * not logged in / authentication / invalid API key → `not-ready`; anything else → `failed`.
 */
export const classifyFailure: (message: string) => EngineError = () =>
  notImplemented('claude-cli classifyFailure')

/** Replaces the home folder with `~` and e-mail addresses with `<email>` before text reaches the UI. */
export const redact: (text: string, home: string) => string = () =>
  notImplemented('claude-cli redact')
