/** Time source and timers for the queue, so tests use a fake clock instead of real waits (spec 049). */
export type Clock = {
  /** Milliseconds since the epoch. */
  now: () => number
  /** Runs `fn` once after `ms` (the cancel grace). Returns a function that clears the timer. */
  setTimer: (fn: () => void, ms: number) => () => void
}

export const systemClock: Clock = {
  now: () => Date.now(),
  setTimer: (fn, ms) => {
    const t = setTimeout(fn, ms)
    return () => clearTimeout(t)
  },
}

/** ISO timestamp for `createdAt` / `startedAt` / `endedAt`. */
export const isoNow = (clock: Clock): string => new Date(clock.now()).toISOString()
