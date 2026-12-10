import type { TrashItem, TrashKind } from '@shared/assets/storage'
import type { Trash } from '../../harness/ports'
import { todo } from '../pending'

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

/**
 * The one trash of the app (ADR 0009). `restore` moves content back to its origins and refuses when
 * something already exists there; then it runs the hook of the item's kind. Kernel `empty()` = `drop({})`.
 */
export function createTrash(deps: TrashDeps): TrashStore {
  return {
    put: (path, meta) => todo('Trash.put', deps, path, meta),
    putMany: (paths, meta) => todo('Trash.putMany', paths, meta),
    restore: (trashId) => todo('Trash.restore', trashId),
    empty: () => todo('Trash.empty'),
    list: () => todo('Trash.list'),
    get: (trashId) => todo('Trash.get', trashId),
    onRestore: (kind, hook) => todo('Trash.onRestore', kind, hook),
    drop: (input) => todo('Trash.drop', input),
    sweep: () => todo('Trash.sweep'),
  }
}

/**
 * W7 owns session restore (review round 1): after a `session` item comes back, push `sessionsChanged` so
 * the sidebar shows it again. W4's delete puts the session folder with `kind: 'session'`.
 */
export const registerSessionRestore = (
  trash: Pick<TrashStore, 'onRestore'>,
  sessionsChanged: () => void,
): void => todo('registerSessionRestore', trash, sessionsChanged)
