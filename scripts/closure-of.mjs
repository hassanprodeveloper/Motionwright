import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { matchesTargets } from './lockfile-closure.mjs'

/**
 * Package names that `root` needs at run time (its dependencies, optional ones included, for the
 * supported machines), from pnpm-lock.yaml. The root itself is included. Sorted, unique names.
 */
export function runtimeClosure(root, lockPath = 'pnpm-lock.yaml') {
  const lock = parse(readFileSync(lockPath, 'utf8'))
  const rootEntry = lock.importers['.'].dependencies?.[root]
  if (!rootEntry) throw new Error(`${root} is not a production dependency`)
  const queue = [`${root}@${rootEntry.version}`]
  const seen = new Set()
  while (queue.length) {
    const key = queue.pop()
    if (seen.has(key)) continue
    seen.add(key)
    const snap = lock.snapshots[key]
    if (!snap) continue
    for (const [n, v] of Object.entries({ ...snap.dependencies, ...snap.optionalDependencies })) {
      queue.push(`${n}@${v}`)
    }
  }
  const names = new Set()
  for (const key of seen) {
    const id = key.replace(/\(.*$/, '')
    const entry = lock.packages[id]
    if (entry && matchesTargets(entry)) names.add(id.slice(0, id.lastIndexOf('@')))
  }
  return [...names].sort()
}
