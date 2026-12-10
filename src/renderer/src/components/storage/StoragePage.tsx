import type { ReactElement } from 'react'
import type { ExportProgress, StorageUsage, TrashItem } from '@shared/assets/storage'
import { pending } from '@shared/assets/pending'

export type StoragePageProps = {
  usage: StorageUsage | undefined
  trash: readonly TrashItem[]
  /** Live export progress (`storage:exportProgress`), absent when no export ran. */
  exportProgress?: ExportProgress
  now: Date
  onRefresh: () => void
  onRestore: (trashId: string) => void
  /** One item, or all when `trashId` is absent (confirms with the dry-run size first). */
  onEmptyTrash: (trashId?: string) => void
  onExport: () => void
  onCancelExport: () => void
  /** Jumps to the session of a tree row. */
  onOpenSession: (sessionId: string) => void
}

/**
 * Disk use and data control (PRD R8, ADR 0009): a usage `Card` with `categoryBars` and free space (`Banner`
 * by `diskLevel`), a `Table` tree of `treeRows` (session → output → version), a trash `Section` of
 * `trashRows` with restore and "Empty trash", and "Export all data" with a `ProgressBar`. Modules are
 * listed by size only; removing them stays on the Setup page.
 */
export function StoragePage(props: StoragePageProps): ReactElement {
  return pending('StoragePage', props)
}
