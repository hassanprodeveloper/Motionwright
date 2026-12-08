import { join } from 'node:path'
import type { ClearHistoryInput, ClearPreview } from '@shared/storage'
import type { VersionStore } from '../versions/store'
import type { StorageFs } from './fs'
import { dirSize } from './usage'

type Deps = {
  /** The generations folder. */
  root: string
  fs: StorageFs
  versions: Pick<VersionStore, 'list' | 'clearHistory'>
  generations: () => Promise<{ id: string; title: string }[]>
  /** The same busy check roll back uses. */
  isBusy: (id: string) => boolean
  /** Called after a generation's old versions are gone, so its chat can mark their results as removed. */
  onRemoved: (id: string, removed: string[]) => Promise<void>
}

/** Clear version history (spec 016): preview first, then delete permanently. The current version stays. */
export function createHistoryClearer({ root, fs, versions, generations, isBusy, onRemoved }: Deps) {
  const bytesOf = async (id: string): Promise<number> => {
    const [, ...older] = await versions.list(id) // newest first: the first is current
    const sizes = await Promise.all([
      ...older.map((v) => dirSize(fs, join(root, id, 'versions', v.id))),
      dirSize(fs, join(root, id, '.trash')),
    ])
    return sizes.reduce((n, s) => n + s.bytes, 0)
  }

  return {
    clear: async ({ ids, dryRun }: ClearHistoryInput): Promise<ClearPreview> => {
      const all = await generations()
      const chosen = ids === 'all' ? all : all.filter((g) => ids.includes(g.id))
      const busy = chosen.filter((g) => isBusy(g.id))
      if (busy.length)
        throw new Error(
          `Wait for the current work to finish on ${busy.map((g) => `"${g.title}"`).join(', ')} first.`,
        )
      const perGeneration: ClearPreview['perGeneration'] = []
      for (const g of chosen) {
        const bytes = await bytesOf(g.id)
        if (bytes === 0) continue
        perGeneration.push({ id: g.id, title: g.title, bytes })
        if (!dryRun) await onRemoved(g.id, await versions.clearHistory(g.id))
      }
      return { bytes: perGeneration.reduce((n, g) => n + g.bytes, 0), perGeneration }
    },
  }
}
