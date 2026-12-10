import type { StorageCategory, StorageUsage, TrashItem } from '@shared/assets/storage'
import { pending } from '@shared/assets/pending'

/** One row of the storage tree: a session, one of its outputs, or one version. */
export type TreeRow = {
  id: string
  name: string
  level: 'session' | 'output' | 'version'
  /** Bytes of current versions (and session files for a session row). */
  current: number
  history: number
  total: number
  isCurrent: boolean
  children?: TreeRow[]
}

/**
 * Sessions → outputs → versions, biggest total first at every level; versions newest number first. A
 * session total includes its own files (`own`, counted as current).
 */
export const treeRows = (sessions: StorageUsage['sessions']): TreeRow[] =>
  pending('treeRows', sessions)

export const CATEGORY_LABEL: Record<StorageCategory, string> = {
  sessions: 'Chats',
  outputs: 'Outputs',
  history: 'Older versions',
  attachments: 'Chat images',
  library: 'Library',
  trash: 'Trash',
  modules: 'Downloaded programs',
  other: 'Other',
}

/** Bars for the usage card: non-empty categories, biggest first, with label, bytes and share of the total. */
export const categoryBars = (
  usage: Pick<StorageUsage, 'categories'>,
): { category: StorageCategory; label: string; bytes: number; share: number }[] =>
  pending('categoryBars', usage)

/** Trash rows with "Deleted 2 days ago · 12 days left" and the restore state. */
export const trashRows = (
  items: readonly TrashItem[],
  now: Date,
): { id: string; name: string; kindLabel: string; detail: string; canRestore: boolean }[] =>
  pending('trashRows', items, now)

/** `ok`, `warn` (under 5 GB) or `error` (under 1 GB). */
export const diskLevel = (freeBytes: number): 'ok' | 'warn' | 'error' =>
  pending('diskLevel', freeBytes)

/** "1.2 GB", "340 MB", "12 KB", "0 B": 1024 based, one decimal when under 10 of the unit. */
export const formatBytes = (bytes: number): string => pending('formatBytes', bytes)
