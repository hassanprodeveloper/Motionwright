import type { VerifyFinding } from '@shared/verify'
import { notImplemented } from '../../harness/not-implemented'

/**
 * `hyperframes lint <dir> --json` (0.10.25), kept from `src/main/guard/hyperframes-lint.ts` (lead decision).
 * Run on the app's Node with ELECTRON_RUN_AS_NODE and telemetry off; the exit code is not trusted, the JSON is.
 */
export const lintArgs: (compositionDir: string) => string[] = () => notImplemented('lintArgs')

/**
 * Errors and warnings as code `hyperframes` (message prefixed with the linter's code, fix = its fixHint,
 * where = file relative to the composition + line); `studio_*` and info findings dropped. Unreadable
 * output throws "The HyperFrames lint gave an answer the app cannot read."
 */
export const parseLintOutput: (stdout: string, compositionDir: string) => VerifyFinding[] = () =>
  notImplemented('parseLintOutput')
