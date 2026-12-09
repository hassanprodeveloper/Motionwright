import { mkdir, readdir, rename, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import type { TrashItem } from '@shared/storage'
import { scanTrash } from './trash-scan'
import type { TrashDeps, TrashEntry } from './trash-scan'

export type { TrashDeps } from './trash-scan'

/** What restore needs from the rest of the app, so the existing restores are reused (ADR 0009). */
export type TrashActions = {
  isBusy: (generationId: string) => boolean
  /** `GenerationStore.restoreFromTrash`: takes the trash folder name. */
  restoreGeneration: (folder: string) => Promise<void>
  restoreLibrary: (library: 'voices' | 'music' | 'media', folder: string) => Promise<void>
  /** After version folders came back: make the highest one current again and unmark its chat results. */
  versionsRestored: (generationId: string, versions: string[]) => Promise<void>
}

const exists = (path: string): Promise<boolean> =>
  stat(path).then(
    () => true,
    () => false,
  )

/** The unified trash: list, restore, empty, expire. IDs are `t:<folder>` or `v:<generation>:<stamp>`. */
export function createTrash(deps: TrashDeps, actions?: TrashActions) {
  const find = async (id: string): Promise<TrashEntry> => {
    const entry = (await scanTrash(deps)).find((e) => e.item.id === id)
    if (!entry) throw new Error('This item is no longer in the trash.')
    return entry
  }
  const dropped = async (entry: TrashEntry): Promise<void> => {
    await rm(entry.path, { recursive: true, force: true })
    if (entry.generationId) {
      const trash = join(deps.dataRoot, 'generations', entry.generationId, '.trash')
      if ((await readdir(trash).catch(() => ['x'])).length === 0)
        await rm(trash, { recursive: true })
    }
  }

  return {
    list: async (): Promise<TrashItem[]> => (await scanTrash(deps)).map((e) => e.item),

    restore: async (id: string): Promise<void> => {
      if (!actions) throw new Error('Restore is not available.')
      const entry = await find(id)
      const { item, parsed, generationId } = entry
      if (!item.restorable) throw new Error(item.reason ?? 'This item cannot be restored.')
      if (item.kind === 'generation') return actions.restoreGeneration(entry.folder)
      if (item.kind === 'library' && parsed?.library)
        return actions.restoreLibrary(parsed.library, entry.folder)
      if (item.kind === 'brand-kit' && parsed) {
        const target = join(deps.dataRoot, 'brand-kits', parsed.id)
        if (await exists(target)) throw new Error('A brand kit with this id already exists.')
        await mkdir(join(deps.dataRoot, 'brand-kits'), { recursive: true })
        return rename(entry.path, target)
      }
      if (item.kind === 'collection' && parsed) {
        const target = join(deps.dataRoot, 'collections', `${parsed.id}.json`)
        if (await exists(target)) throw new Error('A collection with this id already exists.')
        await mkdir(join(deps.dataRoot, 'collections'), { recursive: true })
        await rename(join(entry.path, 'collection.json'), target)
        return rm(entry.path, { recursive: true, force: true })
      }
      if (generationId && entry.versions) {
        if (actions.isBusy(generationId))
          throw new Error('Wait for the current work to finish before restoring versions.')
        await mkdir(join(deps.dataRoot, 'generations', generationId, 'versions'), {
          recursive: true,
        })
        for (const v of entry.versions)
          await rename(
            join(entry.path, v),
            join(deps.dataRoot, 'generations', generationId, 'versions', v),
          )
        await dropped(entry)
        await actions.versionsRestored(generationId, entry.versions)
      }
    },

    /** Deletes every item whose 14 days are over (at app start and when the Storage page opens). */
    sweep: async (): Promise<{ count: number; bytes: number }> => {
      const due = (await scanTrash(deps)).filter(
        (e) => Date.parse(e.item.expiresAt) <= deps.now().getTime(),
      )
      for (const entry of due) await dropped(entry)
      return { count: due.length, bytes: due.reduce((n, e) => n + e.item.bytes, 0) }
    },

    /** Deletes one item, or all of them. With `dryRun` it only returns the size that would be freed. */
    empty: async ({
      trashId,
      dryRun = false,
    }: {
      trashId?: string
      dryRun?: boolean
    }): Promise<{ bytes: number }> => {
      const chosen = trashId ? [await find(trashId)] : await scanTrash(deps)
      if (!dryRun) for (const entry of chosen) await dropped(entry)
      return { bytes: chosen.reduce((n, e) => n + e.item.bytes, 0) }
    },
  }
}
