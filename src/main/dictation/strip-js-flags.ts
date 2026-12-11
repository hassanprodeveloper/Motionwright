// Adapted from Orca src/main/worker-threads/strip-electron-js-flags.ts (MIT, © 2026 Lovecast Inc.).
/**
 * Electron `utilityProcess.fork()` forwards `--js-flags=...` into `process.execArgv`, but Node and
 * `ELECTRON_RUN_AS_NODE` grandchildren reject `--js-flags` with exit code 9. Strip it in place at startup
 * so any child the worker starts never fails.
 */
export function stripElectronJsFlagsFromExecArgv(argv: string[] = process.execArgv): void {
  for (let i = argv.length - 1; i >= 0; i--) {
    const arg = argv[i]
    if (arg === '--js-flags') {
      argv.splice(i, i + 1 < argv.length ? 2 : 1)
    } else if (arg?.startsWith('--js-flags=')) {
      argv.splice(i, 1)
    }
  }
}
