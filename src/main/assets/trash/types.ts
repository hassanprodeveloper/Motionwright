import type { TrashItem, TrashKind } from '@shared/assets/storage'
import type { Trash } from '../../harness/ports'

/**
 * Saved as `<data>/trash/<trashId>/trash.json` beside a `content/` folder holding what was moved.
 * `origins` are the paths the content came from, relative to `<data>`, so restore can put it back.
 */
export type TrashMeta = {
  id: string
  kind: TrashKind
  title: string
  deletedAt: string
  origins: string[]
  /** Extra facts a restore needs (for example the version ids of a `versions` item). */
  extra?: Record<string, unknown>
}

export type TrashDeps = {
  /** The app data folder, `<userData>/data`. */
  dataDir: string
  now: () => Date
  newId: () => string
}

/**
 * Called after an item came back, so its owner can re-adopt it (for example unmark removed versions).
 * `restoredPath` is the absolute path of the first origin (kernel shape); `meta` has all of them.
 */
export type RestoreHook = (restoredPath: string, meta: TrashMeta) => Promise<void>

/**
 * The kernel `Trash` port plus what W7 needs. Kernel `put(path, {kind, title})` must use a `TrashKind`
 * (`session`, `output`, `versions`, `element`, `collection`, `brand-kit`); any other kind throws a plain
 * error. `path` may be a folder or one file (W5 puts `<data>/kits/<id>.json` with kind `brand-kit`).
 */
export type TrashStore = Omit<Trash, 'onRestore'> & {
  /**
   * Assignable to the kernel `Trash.onRestore`. `kind` must be a `TrashKind` (else a plain error); one
   * handler per kind, a second registration replaces the first. Restore succeeds even if the hook throws.
   */
  onRestore: (kind: string, hook: RestoreHook) => void
  /** Several folders as one item (rolled-back versions, a collection with its outputs); they come back together. */
  putMany: (
    paths: string[],
    meta: { kind: TrashKind; title: string; extra?: Record<string, unknown> },
  ) => Promise<string>
  list: () => Promise<TrashItem[]>
  get: (trashId: string) => Promise<TrashMeta | undefined>
  /** Deletes one item or all; with `dryRun` only returns the bytes that would be freed. */
  drop: (input: { trashId?: string; dryRun?: boolean }) => Promise<{ bytes: number }>
  /** Deletes items older than TRASH_DAYS. */
  sweep: () => Promise<{ count: number; bytes: number }>
}
