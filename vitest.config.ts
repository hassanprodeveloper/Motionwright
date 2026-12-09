import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: { '@shared': resolve('src/shared'), '@renderer': resolve('src/renderer/src') },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
    environment: 'node',
    // Many suites spawn processes (fake CLIs, git); the default 5 s is too tight when all run in parallel.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
})
