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

type Waiter = { sessionId: string; grant: () => void }

const abortError = (): Error =>
  new DOMException('Waiting for a turn slot was cancelled', 'AbortError')

/**
 * Global turn limit (ADR 0020, spec 047 AC-24, AC-25). `max` is read at every acquire and release; when it
 * rises, waiters are served oldest first. A ~40-line FIFO semaphore (OpenHands `RunSlot` idea).
 */
export const createTurnLimiter = (max: () => number): TurnLimiter => {
  let taken = 0
  const queue: Waiter[] = []

  const makeRelease = (): Release => {
    let done = false
    return () => {
      if (done) return
      done = true
      taken -= 1
      pump()
    }
  }
  const pump = (): void => {
    while (queue.length > 0 && taken < Math.max(1, max())) {
      const next = queue.shift()
      taken += 1
      next?.grant()
    }
  }

  return {
    acquire: (sessionId, signal) =>
      new Promise<Release>((resolve, reject) => {
        if (signal?.aborted) return reject(abortError())
        const waiter: Waiter = {
          sessionId,
          grant: () => {
            signal?.removeEventListener('abort', onAbort)
            resolve(makeRelease())
          },
        }
        const onAbort = (): void => {
          const i = queue.indexOf(waiter)
          if (i < 0) return
          queue.splice(i, 1)
          reject(abortError())
        }
        signal?.addEventListener('abort', onAbort, { once: true })
        queue.push(waiter)
        pump()
      }),
    waiting: () => queue.map((w) => w.sessionId),
    running: () => taken,
  }
}
