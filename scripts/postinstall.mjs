// Runs after `pnpm install`: make sure the Electron binary is downloaded so `pnpm dev` works.
// pnpm can skip Electron's own install step (e.g. a lockfile-only or cached install), which leaves
// node_modules/electron without `path.txt` and fails with "Electron uninstall".
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { spawnSync } from 'node:child_process'

if (process.env.CI && process.env.ELECTRON_SKIP_BINARY_DOWNLOAD) process.exit(0)

const require = createRequire(import.meta.url)
const electronDir = dirname(require.resolve('electron/package.json'))

if (existsSync(join(electronDir, 'path.txt'))) process.exit(0)

console.log('postinstall: downloading the Electron binary...')
const result = spawnSync(process.execPath, [join(electronDir, 'install.js')], { stdio: 'inherit' })
if (result.status !== 0) {
  console.error('postinstall: Electron download failed. Retry with `node scripts/postinstall.mjs`.')
  process.exit(result.status ?? 1)
}
