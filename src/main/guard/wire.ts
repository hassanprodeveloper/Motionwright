import { join } from 'node:path'
import { app } from 'electron'
import { createCraftGuard } from './craft'
import { createHyperframesLintGuard } from './hyperframes-lint'
import type { DesignGuard } from './port'

/** Real-process wiring: Hyperframes' linter on the app's own Node, plus our own design rules. */
export function createRealGuards(): DesignGuard[] {
  return [
    createHyperframesLintGuard({
      target: () => ({
        file: process.execPath,
        args: [join(app.getAppPath(), 'node_modules', 'hyperframes', 'bin', 'hyperframes.mjs')],
      }),
    }),
    createCraftGuard(),
  ]
}
