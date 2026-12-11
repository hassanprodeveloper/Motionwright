/**
 * What the harness needs to know about the computer (spec 054 AC-16, AC-16b). Electron's `net.isOnline()`
 * and `powerMonitor` live behind this port (`src/main/system/electron-system.ts`), so tests pass fakes.
 */
export type SystemPort = {
  /** True when the computer reports a network connection. */
  isOnline: () => boolean
  /** Runs `listener` when the computer wakes from sleep; returns the unsubscribe. */
  onWake: (listener: () => void) => () => void
}

/** Always online, never wakes: tests and anything not running inside Electron. */
export const noSystem: SystemPort = {
  isOnline: () => true,
  onWake: () => () => undefined,
}
