import type { EngineFailure } from '@shared/engine'
import type { Wait } from './auto-retry-types'
import { BACKOFF_MS, DEFAULT_LIMIT_WAIT_MS } from './wait-text'

/** When a wait ends (epoch ms); undefined for offline, which polls the network instead. */
export const dueAt = (
  failure: EngineFailure,
  kind: Wait['kind'],
  attempt: number,
  now: number,
): number | undefined =>
  kind === 'offline'
    ? undefined
    : kind === 'usage-limit'
      ? failure.resetAt
        ? Date.parse(failure.resetAt)
        : now + DEFAULT_LIMIT_WAIT_MS
      : now + (BACKOFF_MS[attempt - 1] ?? 0)
