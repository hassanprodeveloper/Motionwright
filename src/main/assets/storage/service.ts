import type { ExportProgress, StorageUsage, TrashItem } from '@shared/assets/storage'
import type { TrashStore } from '../trash/store'
import { createExporter } from './export'
import { computeUsage } from './usage'
import type { UsageDeps } from './usage'

export type StorageDeps = {
  /** The user-data folder: holds `data/`, `tools/` and `settings.json`. */
  root: string
  now: () => Date
  freeBytes: () => Promise<number>
  trash: Pick<TrashStore, 'list' | 'get' | 'restore' | 'drop' | 'sweep'>
  /** A turn or a queued/running job in this session; a `versions` restore waits until it is not. */
  isBusy: (sessionId: string) => boolean
  /** Titles and current versions for the tree (W4 sessions, W7 outputs). */
  titles: () => Promise<Pick<UsageDeps, 'sessionTitles' | 'outputs'>>
  /** Save dialog in main; undefined when cancelled. */
  dialog: () => Promise<string | undefined>
  appVersion: string
  /** Pushes `storage:exportProgress`. */
  emit: (progress: ExportProgress) => void
}

/** The storage domain behind `storage:*` (spec 053): usage, trash and export. */
export type StorageService = {
  /** Cached for 60 seconds; `fresh` measures again. Every trash change drops the cache. */
  usage: (fresh?: boolean) => Promise<StorageUsage>
  /** Sweeps expired items first, so the list never shows what is about to go. */
  trashList: () => Promise<TrashItem[]>
  /**
   * A `versions` item (rolled-back versions of `sessions/<sid>/outputs/<oid>`) is refused with a plain
   * reason, nothing moved, while that session is busy, so a running turn's output never changes under it.
   */
  trashRestore: (trashId: string) => Promise<void>
  trashEmpty: (input: { trashId?: string; dryRun?: boolean }) => Promise<{ bytes: number }>
  /**
   * One zip of `settings.json` and `data/` without `data/trash`, `.render`/`work` temp folders and
   * `tools/` (ADR 0009 note): written to `<target>.partial`, renamed when complete, deleted on cancel or
   * failure. Progress: counting → writing → done | cancelled | failed. A second export while one runs throws.
   */
  export: () => Promise<{ saved: boolean }>
  exportCancel: () => void
  /** At app start: sweep the trash and drop the cache. */
  start: () => Promise<void>
}

const TTL_MS = 60_000

export function createStorageService(deps: StorageDeps): StorageService {
  let cached: { at: number; value: Promise<StorageUsage> } | undefined
  const invalidate = (): void => {
    cached = undefined
  }
  const measure = async (): Promise<StorageUsage> => {
    const titles = await deps.titles()
    const usage = await computeUsage({ root: deps.root, ...titles })
    return { ...usage, freeBytes: await deps.freeBytes() }
  }
  const exporter = createExporter(deps)

  return {
    usage: async (fresh = false) => {
      const now = deps.now().getTime()
      if (fresh || !cached || now - cached.at >= TTL_MS) {
        const value = measure()
        cached = { at: now, value }
        value.catch(() => {
          if (cached?.value === value) invalidate()
        })
      }
      return cached.value
    },
    trashList: async () => {
      const swept = await deps.trash.sweep()
      if (swept.count) invalidate()
      return deps.trash.list()
    },
    trashRestore: async (trashId) => {
      const meta = await deps.trash.get(trashId)
      const [area, sid] = meta?.origins[0]?.split(/[\\/]/) ?? []
      if (meta?.kind === 'versions' && area === 'sessions' && sid && deps.isBusy(sid))
        throw new Error('That chat is still working; restore these versions when it is done.')
      await deps.trash.restore(trashId)
      invalidate()
    },
    trashEmpty: async (input) => {
      const result = await deps.trash.drop(input)
      if (!input.dryRun) invalidate()
      return result
    },
    export: () => exporter.run(),
    exportCancel: () => exporter.cancel(),
    start: async () => {
      await deps.trash.sweep()
      invalidate()
    },
  }
}
