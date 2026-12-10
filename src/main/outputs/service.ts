import type { GalleryFilter, GalleryItem, OutputDetail } from '@shared/assets/gallery'
import type { Output, OutputRef, VersionId } from '@shared/outputs'
import type { TrashStore } from '../assets/trash/store'
import { BUSY, cardOf, checkTitle, detailOf } from './cards'
import type { Thumbnailer } from './cards'
import { exportOutput } from './export'
import type { FolderDialog, SaveDialog } from './export'
import { filterItems, newestFirst } from './gallery'
import type { OutputFiles } from './store'
import { VersionsExtraSchema } from './versions'

/** `createThumbnailer` (./thumbnail.ts): makes `<vN>/thumb.jpg` for a video version once. */
export type { Thumbnailer } from './cards'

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

/** `sessions/<sid>/outputs/<oid>` → the ref. */
const refOfOrigin = (origin: string | undefined): OutputRef | undefined => {
  const parts = origin?.split(/[\\/]/) ?? []
  const [sessions, sessionId, outputs, outputId] = parts
  if (sessions !== 'sessions' || outputs !== 'outputs' || !sessionId || !outputId) return undefined
  return { sessionId, outputId }
}

/**
 * Registers trash hooks at creation: an `output` restore re-lists it, a `versions` restore calls
 * `store.adoptVersions` and unmarks the chat blocks.
 */
export function createOutputService(deps: OutputServiceDeps): OutputService {
  const { store } = deps
  const card = async (o: Output): Promise<GalleryItem> =>
    cardOf(store, deps.thumbnailer, o, await deps.sessionTitles())
  const load = async (ref: OutputRef): Promise<Output> => {
    const o = await store.get(ref.sessionId, ref.outputId)
    if (!o) throw new Error('This output does not exist.')
    return o
  }
  deps.trash.onRestore('output', async (_path, meta) => {
    deps.changed(refOfOrigin(meta.origins[0])?.sessionId)
  })
  deps.trash.onRestore('versions', async (_path, meta) => {
    const extra = VersionsExtraSchema.safeParse(meta.extra)
    if (!extra.success) return
    const { sessionId, outputId, versions } = extra.data
    const o = await store.adoptVersions(sessionId, outputId)
    await deps.markRemoved({ sessionId, outputId }, versions, false)
    if (o.kind === 'brand-kit') await deps.restoreKit(o)
    deps.changed(sessionId)
  })

  return {
    list: async (filter) => {
      const titles = await deps.sessionTitles()
      const outputs = await store.list(filter.sessionId)
      const items = await Promise.all(
        outputs.map((o) => cardOf(store, deps.thumbnailer, o, titles)),
      )
      return newestFirst(filterItems(items, filter))
    },
    get: async (ref) => {
      const o = await store.get(ref.sessionId, ref.outputId)
      return o ? detailOf(store, o) : null
    },
    rename: async (ref, title) => {
      const o = await store.rename(ref.sessionId, ref.outputId, checkTitle(title))
      deps.changed(ref.sessionId)
      return card(o)
    },
    export: async (ref, versionId) => {
      const o = await load(ref)
      const absolutePath = (rel: string): string => store.absolutePath(o.sessionId, o.id, rel)
      return exportOutput({ absolutePath, dialog: deps.dialog, folder: deps.folder }, o, versionId)
    },
    delete: async (ref) => {
      if (deps.isBusy(ref.sessionId)) throw new Error(BUSY)
      const trashId = await store.remove(ref.sessionId, ref.outputId)
      deps.changed(ref.sessionId)
      return { trashId }
    },
    restore: async (trashId) => {
      const meta = await deps.trash.get(trashId)
      const ref = meta?.kind === 'output' ? refOfOrigin(meta.origins[0]) : undefined
      if (!ref) throw new Error('This item is not an output in the trash.')
      await deps.trash.restore(trashId)
      return card(await load(ref))
    },
    rollback: async (ref, to) => {
      if (deps.isBusy(ref.sessionId)) throw new Error(BUSY)
      const before = await load(ref)
      const after = await store.rollback(ref.sessionId, ref.outputId, to)
      const kept = new Set(after.versions.map((v) => v.id))
      const removed = before.versions.map((v) => v.id).filter((id) => !kept.has(id))
      await deps.markRemoved(ref, removed, true)
      if (after.kind === 'brand-kit') await deps.restoreKit(after)
      deps.changed(ref.sessionId)
      return after
    },
  }
}
