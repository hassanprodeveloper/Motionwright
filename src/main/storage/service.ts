import { join } from 'node:path'
import type {
  ClearHistoryInput,
  ClearPreview,
  ExportProgress,
  StorageUsage,
  TrashItem,
} from '@shared/storage'
import type { VersionStore } from '../versions/store'
import { createCacheCleaner } from './clean'
import { createExporter } from './export'
import { realFs } from './fs'
import type { StorageFs } from './fs'
import { createHistoryClearer } from './history'
import { sweepStaleRenders } from './render-sweep'
import { createTrash } from './trash'
import { computeUsage } from './usage'
import { createUsageCache } from './usage-cache'

export type StorageDeps = {
  /** The user-data folder. */
  root: string
  now: () => Date
  freeBytes: () => Promise<number>
  fs?: StorageFs
  generations: () => Promise<{ id: string; title: string }[]>
  versions: Pick<VersionStore, 'list' | 'clearHistory' | 'current' | 'adoptCurrent'>
  /** The busy check roll back uses: a turn or a render runs. */
  isBusy: (generationId: string) => boolean
  /** Marks the chat results of these versions as removed (true) or back (false). */
  markRemoved: (generationId: string, versionIds: string[], removed: boolean) => Promise<void>
  restoreGeneration: (folder: string) => Promise<void>
  restoreLibrary: (library: 'voices' | 'music' | 'media', folder: string) => Promise<void>
  dialog: () => Promise<string | undefined>
  appVersion: string
  emit: (progress: ExportProgress) => void
}

/** The storage domain (spec 016): usage, clean-up, history, trash and export behind one object. */
export function createStorageService(deps: StorageDeps) {
  const fs = deps.fs ?? realFs
  const generationsRoot = join(deps.root, 'data', 'generations')
  const cache = createUsageCache({
    now: () => deps.now().getTime(),
    freeBytes: deps.freeBytes,
    measure: async () =>
      computeUsage({
        root: deps.root,
        fs,
        titles: Object.fromEntries((await deps.generations()).map((g) => [g.id, g.title])),
      }),
  })
  const ids = async (): Promise<string[]> => (await deps.generations()).map((g) => g.id)
  const cleaner = createCacheCleaner({
    root: generationsRoot,
    fs,
    ids,
    isBusy: deps.isBusy,
    isFinal: async (id) => (await deps.versions.current(id))?.stage === 'final',
  })
  const history = createHistoryClearer({
    root: generationsRoot,
    fs,
    versions: deps.versions,
    generations: deps.generations,
    isBusy: deps.isBusy,
    onRemoved: (id, removed) => deps.markRemoved(id, removed, true),
  })
  const trash = createTrash(
    {
      dataRoot: join(deps.root, 'data'),
      fs,
      now: deps.now,
      titleOf: async (id) => (await deps.generations()).find((g) => g.id === id)?.title,
    },
    {
      isBusy: deps.isBusy,
      restoreGeneration: deps.restoreGeneration,
      restoreLibrary: deps.restoreLibrary,
      versionsRestored: async (id, versions) => {
        await deps.versions.adoptCurrent(id)
        await deps.markRemoved(id, versions, false)
      },
    },
  )
  const exporter = createExporter({
    root: deps.root,
    fs,
    dialog: deps.dialog,
    appVersion: deps.appVersion,
    now: deps.now,
    emit: deps.emit,
  })
  const changed = <T>(value: T): T => {
    cache.invalidate()
    return value
  }

  return {
    usage: (fresh = false): Promise<StorageUsage> => {
      if (fresh) cache.invalidate()
      return cache.get()
    },
    clearCaches: async (input: { dryRun: boolean }): Promise<{ bytes: number }> =>
      changed(await cleaner.clear(input)),
    clearHistory: async (input: ClearHistoryInput): Promise<ClearPreview> =>
      changed(await history.clear(input)),
    /** Removes expired items first, so the list never shows what the sweep is about to delete. */
    trashList: async (): Promise<TrashItem[]> => {
      if ((await trash.sweep()).count > 0) cache.invalidate()
      return trash.list()
    },
    trashRestore: async (trashId: string): Promise<void> => changed(await trash.restore(trashId)),
    trashEmpty: async (input: { trashId?: string; dryRun?: boolean }): Promise<{ bytes: number }> =>
      changed(await trash.empty(input)),
    export: (): Promise<{ saved: boolean }> => exporter.run(),
    exportCancel: (): void => exporter.cancel(),
    /** At app start: expire the trash and remove render temp folders older than a day. */
    start: async (): Promise<void> => {
      await trash.sweep()
      await sweepStaleRenders({ root: generationsRoot, now: deps.now, isBusy: deps.isBusy })
      cache.invalidate()
    },
  }
}
export type StorageService = ReturnType<typeof createStorageService>
