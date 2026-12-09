import { readFileSync } from 'node:fs'
import { parse } from 'yaml'

/** The machines we support (ADR 0006), as pnpm/npm os and cpu names. */
export const TARGETS = [
  { os: 'darwin', cpu: 'arm64' },
  { os: 'darwin', cpu: 'x64' },
  { os: 'win32', cpu: 'x64' },
]

const asList = (v) => (Array.isArray(v) ? v : v ? [v] : [])

/** True when a lockfile package entry installs on at least one supported machine. */
export function matchesTargets(entry) {
  const os = asList(entry.os)
  const cpu = asList(entry.cpu)
  return TARGETS.some(
    (t) => (os.length === 0 || os.includes(t.os)) && (cpu.length === 0 || cpu.includes(t.cpu)),
  )
}

/**
 * Production packages from pnpm-lock.yaml: everything reachable from `dependencies` of the root
 * importer, optional dependencies included, filtered to the supported machines.
 * Returns [{ name, version }] sorted by name then version.
 */
export function productionClosure(lockText) {
  const lock = parse(lockText)
  const root = lock.importers['.']
  const queue = Object.entries(root.dependencies ?? {}).map(([n, v]) => `${n}@${v.version}`)
  const seen = new Set()
  while (queue.length) {
    const key = queue.pop()
    if (seen.has(key)) continue
    seen.add(key)
    const snap = lock.snapshots[key]
    if (!snap) continue
    const deps = { ...snap.dependencies, ...snap.optionalDependencies }
    for (const [n, v] of Object.entries(deps)) queue.push(`${n}@${v}`)
  }
  const found = new Map()
  for (const key of seen) {
    const id = key.replace(/\(.*$/, '')
    const entry = lock.packages[id]
    if (!entry || !matchesTargets(entry)) continue
    const cut = id.lastIndexOf('@')
    found.set(id, { name: id.slice(0, cut), version: id.slice(cut + 1) })
  }
  return [...found.values()].sort(
    (a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version),
  )
}

export const readClosure = (lockPath = 'pnpm-lock.yaml') =>
  productionClosure(readFileSync(lockPath, 'utf8'))
