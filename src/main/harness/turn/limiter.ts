import { notImplemented } from '../not-implemented'

/** Gives a slot back; calling it twice is a no-op. */
export type Release = () => void

export type TurnLimiter = {
  /**
   * Resolves with a release when fewer than `max()` slots are taken; otherwise waits in one FIFO across all
   * sessions. Rejects with an `AbortError` and leaves the FIFO when `signal` aborts while waiting.
   */
  acquire: (sessionId: string, signal?: AbortSignal) => Promise<Release>
  /** Session ids waiting for a slot, oldest first. */
  waiting: () => string[]
  /** Slots taken now. */
  running: () => number
}

/**
 * Global turn limit (ADR 0020, spec 047 AC-24, AC-25). `max` is read at every acquire and release; when it
 * rises, waiters are served oldest first.
 */
export const createTurnLimiter: (max: () => number) => TurnLimiter = () =>
  notImplemented('createTurnLimiter')
