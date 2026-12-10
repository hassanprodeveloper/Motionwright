import type { ExportProgress, StorageUsage, TrashItem } from '@shared/assets/storage'
import type { TrashStore } from '../trash/store'
import { todo } from '../pending'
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

export function createStorageService(deps: StorageDeps): StorageService {
  return {
    usage: (fresh) => todo('StorageService.usage', deps, fresh),
    trashList: () => todo('StorageService.trashList'),
    trashRestore: (trashId) => todo('StorageService.trashRestore', trashId),
    trashEmpty: (input) => todo('StorageService.trashEmpty', input),
    export: () => todo('StorageService.export'),
    exportCancel: () => todo('StorageService.exportCancel'),
    start: () => todo('StorageService.start'),
  }
}
