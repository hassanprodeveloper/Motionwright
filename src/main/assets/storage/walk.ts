import { join } from 'node:path'
import { isMissing } from './fs'
import type { StorageFs } from './fs'

const CONCURRENCY = 8

/** Runs at most `CONCURRENCY` listings at once. */
function createLimiter() {
  let active = 0
  const waiting: (() => void)[] = []
  return async <T>(task: () => Promise<T>): Promise<T> => {
    if (active >= CONCURRENCY) await new Promise<void>((resolve) => waiting.push(resolve))
    active += 1
    try {
      return await task()
    } finally {
      active -= 1
      waiting.shift()?.()
    }
  }
}

export type WalkResult = { unreadable: number }

/**
 * Visits every file under `path` (symlinks are not followed, a hard-linked file is visited once).
 * A missing folder is empty; a folder that cannot be read is skipped and counted.
 */
export async function walk(
  fs: StorageFs,
  path: string,
  onFile: (segments: string[], size: number) => void,
  seen: Set<string> = new Set(),
): Promise<WalkResult> {
  const limit = createLimiter()
  const result: WalkResult = { unreadable: 0 }
  const visit = async (dir: string, segments: string[]): Promise<void> => {
    let entries
    try {
      entries = await limit(() => fs.list(dir))
    } catch (error) {
      if (!isMissing(error)) result.unreadable += 1
      return
    }
    await Promise.all(
      entries.map(async (e) => {
        if (e.kind === 'dir') return visit(join(dir, e.name), [...segments, e.name])
        if (e.kind !== 'file') return
        if (e.id && seen.has(e.id)) return
        if (e.id) seen.add(e.id)
        onFile([...segments, e.name], e.size)
      }),
    )
  }
  await visit(path, [])
  return result
}
