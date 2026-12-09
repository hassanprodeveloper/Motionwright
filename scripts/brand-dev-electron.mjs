// macOS shows the bundle name in the menu bar and Dock. `pnpm dev` runs the stock Electron.app,
// so rename and re-icon that dev copy. Packaged builds already use productName.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const APP_NAME = 'Motionwright'

/** Pure: sets CFBundleName and CFBundleDisplayName in an Info.plist text. */
export function brandPlist(xml, name = APP_NAME) {
  return ['CFBundleName', 'CFBundleDisplayName'].reduce(
    (text, key) =>
      text.replace(new RegExp(`(<key>${key}</key>\\s*<string>)[^<]*(</string>)`), `$1${name}$2`),
    xml,
  )
}

function main() {
  if (process.platform !== 'darwin') return
  const root = fileURLToPath(new URL('..', import.meta.url))
  const app = join(root, 'node_modules/electron/dist/Electron.app/Contents')
  const plist = join(app, 'Info.plist')
  if (!existsSync(plist)) return
  const before = readFileSync(plist, 'utf8')
  const after = brandPlist(before)
  if (after !== before) writeFileSync(plist, after)
  const icon = join(root, 'build/icon.icns')
  if (existsSync(icon)) copyFileSync(icon, join(app, 'Resources/electron.icns'))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
