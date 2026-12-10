import type { GalleryFilter, GalleryItem, OutputDetail } from '@shared/assets/gallery'
import type { Output, OutputRef, VersionId } from '@shared/outputs'
import type { TrashStore } from '../assets/trash/store'
import { todo } from '../assets/pending'
import type { FolderDialog, SaveDialog } from './export'
import type { OutputFiles } from './store'

/** `createThumbnailer` (./thumbnail.ts): makes `<vN>/thumb.jpg` for a video version once. */
export type Thumbnailer = (video: string, target: string, seconds?: number) => Promise<boolean>

export type OutputServiceDeps = {
  store: OutputFiles
  trash: Pick<TrashStore, 'restore' | 'onRestore' | 'get'>
  /** Session titles by id (W4 `SessionStore.list`). */
  sessionTitles: () => Promise<Map<string, string>>
  /**
   * True while a turn runs or any job of the session is queued or running (`TurnRunner.isRunning` or
   * `JobQueue.list({ sessionId })`). Stricter than the `working` status (turn or waited job): a job nobody
   * waits on can still add a version, so delete and rollback wait for it too.
   */
  isBusy: (sessionId: string) => boolean
  /** Marks the chat `output` blocks of these versions as removed (true) or back (false). W4 provides it. */
  markRemoved: (ref: OutputRef, versionIds: VersionId[], removed: boolean) => Promise<void>
  thumbnailer: Thumbnailer
  /**
   * After a `brand-kit` output's current version changed (rollback, or a `versions` trash item restored):
   * W5's `restoreKit(dataDir, outputs)` result. It copies that
   * version's kit file back to `<data>/kits/<id>.json`, so the kit matches the output.
   */
  restoreKit: (output: Output) => Promise<void>
  dialog: SaveDialog
  folder: FolderDialog
  /** Pushes `outputs:changed`. */
  changed: (sessionId?: string) => void
}

/** What the Gallery and the output detail can do, behind the `outputs:*` channels (spec 053). */
export type OutputService = {
  list: (filter: GalleryFilter) => Promise<GalleryItem[]>
  get: (ref: OutputRef) => Promise<OutputDetail | null>
  rename: (ref: OutputRef, title: string) => Promise<GalleryItem>
  export: (ref: OutputRef, versionId?: VersionId) => Promise<{ saved: boolean }>
  /** Refused while the session works. */
  delete: (ref: OutputRef) => Promise<{ trashId: string }>
  restore: (trashId: string) => Promise<GalleryItem>
  /** Refused while the session works; marks the removed versions' chat blocks. */
  rollback: (ref: OutputRef, to: VersionId) => Promise<Output>
}

/**
 * Registers trash hooks at creation: an `output` restore re-lists it, a `versions` restore calls
 * `store.adoptVersions` and unmarks the chat blocks.
 */
export function createOutputService(deps: OutputServiceDeps): OutputService {
  return {
    list: (filter) => todo('OutputService.list', deps, filter),
    get: (ref) => todo('OutputService.get', ref),
    rename: (ref, title) => todo('OutputService.rename', ref, title),
    export: (ref, versionId) => todo('OutputService.export', ref, versionId),
    delete: (ref) => todo('OutputService.delete', ref),
    restore: (trashId) => todo('OutputService.restore', trashId),
    rollback: (ref, to) => todo('OutputService.rollback', ref, to),
  }
}
