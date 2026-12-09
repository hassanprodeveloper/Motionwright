import { execFile } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { copyrightLine, flatten } from './notices-format.mjs'
import { readClosure } from './lockfile-closure.mjs'

const run = promisify(execFile)
const PLATFORM_FILE = 'scripts/platform-licences.json'

/** Production packages installed on this machine, from pnpm's own listing. */
export async function installedRows() {
  const { stdout } = await run('pnpm', ['licenses', 'list', '--prod', '--json'], {
    maxBuffer: 64 * 1024 * 1024,
  })
  return flatten(JSON.parse(stdout))
}

/** Licence data for packages of other supported machines, taken from the npm registry (see --refresh-platforms). */
export function platformRows() {
  return JSON.parse(readFileSync(PLATFORM_FILE, 'utf8'))
}

/** Looks up the registry for closure packages that are not installed here and saves them. */
export async function refreshPlatformRows(installed) {
  const have = new Set(installed.map((r) => `${r.name}@${r.version}`))
  const missing = readClosure().filter((p) => !have.has(`${p.name}@${p.version}`))
  const rows = []
  for (const p of missing) {
    const spec = `${p.name}@${p.version}`
    const { stdout } = await run('npm', ['view', spec, 'license', 'homepage', '--json'])
    const info = JSON.parse(stdout)
    rows.push({
      name: p.name,
      version: p.version,
      license: info.license,
      homepage: info.homepage ?? '',
    })
  }
  return rows
}

/** Licence text and copyright line from the package folder, if a licence file is there. */
export function licenceText(dir) {
  if (!dir || !existsSync(dir)) return undefined
  const file = readdirSync(dir).find((f) => /^(licen[sc]e|copying)(\.|$)/i.test(f))
  if (!file) return undefined
  const text = readFileSync(join(dir, file), 'utf8')
  // Apache-2.0 section 4(d): carry the upstream NOTICE file when the package has one.
  const notice = readdirSync(dir).find((f) => /^notice(\.|$)/i.test(f))
  const extra = notice
    ? `\n\nNOTICE file of this package:\n${readFileSync(join(dir, notice), 'utf8')}`
    : ''
  return { text: text + extra, copyright: copyrightLine(text) }
}

/** Direct production dependencies named in package.json. */
export function directDependencies() {
  return new Set(Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies ?? {}))
}

/** The shipped module manifests (downloaded programs and the bundled Hyperframes). */
export function manifests() {
  const dir = 'src/main/modules/manifests'
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
}

/** Wheel names and versions the speech runtime installs, from its manifest (darwin-x64 set). */
export function wheels(manifest) {
  const art = manifest.delivery.artifacts?.['darwin-x64']
  return (art?.extras ?? [])
    .filter((e) => e.kind === 'wheel')
    .map((e) =>
      e.path
        .replace(/^wheels\//, '')
        .split('-')
        .slice(0, 2)
        .join(' '),
    )
}
