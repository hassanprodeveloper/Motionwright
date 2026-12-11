/**
 * Runs queue operations one at a time, in call order (spec 049). Every save and push goes through it,
 * so listeners see changes in order and read-modify-write of a job file never races.
 */
export type Serial = {
  run: <T>(fn: () => Promise<T>) => Promise<T>
  /** Resolves once no operation is queued or running, including ones started while waiting. */
  idle: () => Promise<void>
}

const nextMacrotask = (): Promise<void> => new Promise((resolve) => setImmediate(resolve))

export function createSerial(): Serial {
  let tail: Promise<unknown> = Promise.resolve()
  return {
    run: (fn) => {
      const p = tail.then(fn)
      tail = p.catch(() => undefined)
      return p
    },
    idle: async () => {
      for (;;) {
        const seen = tail
        await seen
        // Let settled runner promises schedule their follow-up work before checking again.
        await nextMacrotask()
        if (seen === tail) return
      }
    },
  }
}
