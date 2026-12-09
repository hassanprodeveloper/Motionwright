export type ErrorLog = {
  add: (line: string) => void
  /** Oldest first. */
  lines: () => string[]
}

/** A small in-memory ring of recent error lines from the main process. Nothing is written to disk. */
export function createErrorLog(capacity = 20): ErrorLog {
  const buffer: string[] = []
  return {
    add: (line) => {
      buffer.push(line.split('\n')[0] ?? '')
      if (buffer.length > capacity) buffer.shift()
    },
    lines: () => [...buffer],
  }
}

/**
 * Records `console.error` calls and uncaught exceptions (monitor only, so the default behaviour of
 * both is unchanged). Returns the log.
 */
export function installErrorLog(log: ErrorLog = createErrorLog()): ErrorLog {
  const original = console.error.bind(console)
  console.error = (...args: unknown[]) => {
    log.add(args.map((a) => (a instanceof Error ? `${a.name}: ${a.message}` : String(a))).join(' '))
    original(...args)
  }
  process.on('uncaughtExceptionMonitor', (err) => log.add(`Uncaught ${err.name}: ${err.message}`))
  return log
}
