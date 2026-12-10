/** Time source for the queue, so tests can use a fake clock (spec 049). */
export type Clock = {
  /** Milliseconds since the epoch. */
  now: () => number
}

export const systemClock: Clock = { now: () => Date.now() }

/** ISO timestamp for `createdAt` / `startedAt` / `endedAt`. */
export const isoNow = (clock: Clock): string => new Date(clock.now()).toISOString()
