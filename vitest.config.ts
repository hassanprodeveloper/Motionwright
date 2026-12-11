import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

/**
 * Contract-phase tests are named `*.pending.test.ts(x)` (docs/BUILD-PLAN.md). They describe behaviour
 * not built yet, so `pnpm test` skips them and `pnpm test:pending` runs only them. A builder renames a
 * file to `*.test.ts(x)` once it passes.
 */
const PENDING = '**/*.pending.test.{ts,tsx}'
const onlyPending = process.env.MW_PENDING === '1'

export default defineConfig({
  resolve: {
    alias: { '@shared': resolve('src/shared'), '@renderer': resolve('src/renderer/src') },
  },
  test: {
    include: onlyPending ? [`src/${PENDING}`] : ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
    exclude: onlyPending ? ['**/node_modules/**', '.claude/**'] : ['**/node_modules/**', '.claude/**', PENDING],
    environment: 'node',
    // The Material package ships extensionless ESM imports that Node cannot load, so vitest bundles it.
    server: { deps: { inline: ['@material/material-color-utilities'] } },
    // Many suites spawn processes (fake CLIs, git); the default 5 s is too tight when all run in parallel.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
})
