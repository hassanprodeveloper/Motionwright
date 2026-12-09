import { join } from 'node:path'
import { StorageCategory } from '@shared/storage'
import type { StorageUsage } from '@shared/storage'
import { classify, generationOf, moduleOf } from './classify'
import type { StorageFs } from './fs'
import { walk } from './walk'

type Deps = {
  /** The user-data folder. */
  root: string
  fs: StorageFs
  /** Titles by generation id; an unknown id shows as itself. */
  titles: Record<string, string>
}

/** Size of everything under one folder; `unreadable` counts folders that could not be read. */
export async function dirSize(
  fs: StorageFs,
  path: string,
): Promise<{ bytes: number; unreadable: number }> {
  let bytes = 0
  const { unreadable } = await walk(fs, path, (_segments, size) => (bytes += size))
  return { bytes, unreadable }
}

/** The highest version folder of every generation: that one is "outputs", the rest "history". */
async function currentVersions(fs: StorageFs, root: string): Promise<Map<string, string>> {
  const found = new Map<string, string>()
  const generations = await fs.list(join(root, 'data', 'generations')).catch(() => [])
  await Promise.all(
    generations
      .filter((g) => g.kind === 'dir')
      .map(async (g) => {
        const versions = await fs
          .list(join(root, 'data', 'generations', g.name, 'versions'))
          .catch(() => [])
        const numbers = versions
          .filter((v) => v.kind === 'dir' && /^v[1-9]\d*$/.test(v.name))
          .map((v) => Number(v.name.slice(1)))
        if (numbers.length) found.set(g.name, `v${Math.max(...numbers)}`)
      }),
  )
  return found
}

/** Bytes by category, per module and per generation, without free space (the caller adds it). */
export async function computeUsage({
  root,
  fs,
  titles,
}: Deps): Promise<Omit<StorageUsage, 'freeBytes'>> {
  const current = await currentVersions(fs, root)
  const categories = Object.fromEntries(StorageCategory.options.map((c) => [c, 0])) as Record<
    StorageCategory,
    number
  >
  const modules = new Map<string, number>()
  const generations = new Map<
    string,
    { outputs: number; history: number; versions: Map<string, number> }
  >()
  const seen = new Set<string>()
  const onFile = (segments: string[], size: number): void => {
    const category = classify(segments, (g) => current.get(g))
    categories[category] += size
    const module = moduleOf(segments)
    if (module) modules.set(module, (modules.get(module) ?? 0) + size)
    const generation = generationOf(segments)
    if (generation && (category === 'outputs' || category === 'history')) {
      const row = generations.get(generation) ?? { outputs: 0, history: 0, versions: new Map() }
      row[category] += size
      const version = segments[3] === 'versions' ? segments[4] : undefined
      if (version) row.versions.set(version, (row.versions.get(version) ?? 0) + size)
      generations.set(generation, row)
    }
  }
  // Walk from the user-data folder but only the two roots the app owns.
  const prefixed = (top: string) => (segments: string[], size: number) =>
    onFile([top, ...segments], size)
  const results = await Promise.all(
    ['data', 'tools'].map((top) => walk(fs, join(root, top), prefixed(top), seen)),
  )
  return {
    categories,
    modules: [...modules].map(([id, bytes]) => ({ id, bytes })),
    generations: [...generations].map(([id, { outputs, history, versions }]) => ({
      id,
      title: titles[id] ?? id,
      outputs,
      history,
      versions: [...versions].map(([vid, bytes]) => ({ id: vid, bytes })),
    })),
    unreadable: results.reduce((n, r) => n + r.unreadable, 0),
  }
}
