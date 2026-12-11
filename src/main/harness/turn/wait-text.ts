import type { EngineFailure } from '@shared/engine'

/** Poll the network every 15 s while offline (spec 054 AC-16). */
export const OFFLINE_POLL_MS = 15_000
/** Back-off before each automatic retry of a temporary failure; at most three (AC-16, AC-18). */
export const BACKOFF_MS = [30_000, 2 * 60_000, 10 * 60_000] as const
/** A usage limit with no reset time waits this long. */
export const DEFAULT_LIMIT_WAIT_MS = 60 * 60_000

export type WaitKind = 'offline' | 'usage-limit' | 'backoff'

const clock = (at: number): string =>
  new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })

const spoken = (ms: number): string =>
  ms < 60_000 ? `${Math.round(ms / 1000)} seconds` : `${Math.round(ms / 60_000)} minutes`

/** The notice line the user sees while the session waits (plain words). */
export const waitText = (kind: WaitKind, at: number | undefined, attempt: number): string => {
  if (kind === 'offline') return 'Waiting for the internet. I will carry on when it is back.'
  if (kind === 'usage-limit')
    return `Claude usage limit reached. Will carry on at ${clock(at ?? 0)}`
  const wait = BACKOFF_MS[Math.max(0, attempt - 1)] ?? 0
  return `Claude had a temporary problem. Trying again in ${spoken(wait)} (try ${attempt} of ${BACKOFF_MS.length}).`
}

/** Short label for the status line. */
export const waitLabel = (kind: WaitKind): string =>
  kind === 'offline'
    ? 'Waiting for the internet'
    : kind === 'usage-limit'
      ? 'Waiting for the Claude usage limit'
      : 'Trying again soon'

/** The kind of wait a failure gets; `offline` while the computer reports it is online counts as a back-off. */
export const kindFor = (failure: EngineFailure, online: boolean): WaitKind =>
  failure.kind === 'usage-limit'
    ? 'usage-limit'
    : failure.kind === 'offline' && !online
      ? 'offline'
      : 'backoff'
