import type { StorageCategory, StorageUsage, TrashItem, TrashKind } from '@shared/assets/storage'
import {
  LOW_DISK_ERROR_BYTES,
  LOW_DISK_WARN_BYTES,
  StorageCategory as Categories,
} from '@shared/assets/storage'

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

const biggestFirst = (a: TreeRow, b: TreeRow): number => b.total - a.total

/**
 * Sessions → outputs → versions, biggest total first at every level; versions newest number first. A
 * session total includes its own files (`own`, counted as current).
 */
export const treeRows = (sessions: StorageUsage['sessions']): TreeRow[] =>
  sessions
    .map((s): TreeRow => {
      const outputs = s.outputs
        .map((o): TreeRow => ({
          id: o.id,
          name: o.title,
          level: 'output',
          current: o.current,
          history: o.history,
          total: o.current + o.history,
          isCurrent: true,
          children: [...o.versions]
            .sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }))
            .map((v) => ({
              id: v.id,
              name: v.id,
              level: 'version',
              current: v.isCurrent ? v.bytes : 0,
              history: v.isCurrent ? 0 : v.bytes,
              total: v.bytes,
              isCurrent: v.isCurrent,
            })),
        }))
        .sort(biggestFirst)
      const current = s.own + outputs.reduce((n, o) => n + o.current, 0)
      const history = outputs.reduce((n, o) => n + o.history, 0)
      return {
        id: s.id,
        name: s.title,
        level: 'session',
        current,
        history,
        total: current + history,
        isCurrent: true,
        children: outputs,
      }
    })
    .sort(biggestFirst)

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
): { category: StorageCategory; label: string; bytes: number; share: number }[] => {
  const entries = Categories.options.map((category) => ({
    category,
    bytes: usage.categories[category] ?? 0,
  }))
  const total = entries.reduce((n, e) => n + e.bytes, 0)
  return entries
    .filter((e) => e.bytes > 0)
    .sort((a, b) => b.bytes - a.bytes)
    .map((e) => ({ ...e, label: CATEGORY_LABEL[e.category], share: e.bytes / total }))
}

export const TRASH_KIND_LABEL: Record<TrashKind, string> = {
  session: 'Chat',
  output: 'Output',
  versions: 'Older versions',
  element: 'Library element',
  collection: 'Collection',
  'brand-kit': 'Brand kit',
}

const DAY = 24 * 60 * 60 * 1000
const days = (n: number): string => (n === 1 ? '1 day' : `${String(n)} days`)

/** Trash rows with "Deleted 2 days ago · 12 days left" and the restore state. */
export const trashRows = (
  items: readonly TrashItem[],
  now: Date,
): { id: string; name: string; kindLabel: string; detail: string; canRestore: boolean }[] =>
  items.map((item) => {
    const ago = Math.floor((now.getTime() - Date.parse(item.deletedAt)) / DAY)
    const left = Math.max(0, Math.ceil((Date.parse(item.expiresAt) - now.getTime()) / DAY))
    const deleted = ago < 1 ? 'Deleted today' : `Deleted ${days(ago)} ago`
    const stays = left < 1 ? 'removed soon' : `${days(left)} left`
    return {
      id: item.id,
      name: item.name,
      kindLabel: TRASH_KIND_LABEL[item.kind],
      detail: `${deleted} · ${stays}`,
      canRestore: item.restorable,
    }
  })

/** `ok`, `warn` (under 5 GB) or `error` (under 1 GB). */
export const diskLevel = (freeBytes: number): 'ok' | 'warn' | 'error' =>
  freeBytes < LOW_DISK_ERROR_BYTES ? 'error' : freeBytes < LOW_DISK_WARN_BYTES ? 'warn' : 'ok'

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const

/** "1.2 GB", "340 MB", "12 KB", "0 B": 1024 based, one decimal when under 10 of the unit. */
export const formatBytes = (bytes: number): string => {
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024
    unit += 1
  }
  const text = unit > 0 && value < 10 ? value.toFixed(1) : String(Math.round(value))
  return `${text} ${UNITS[unit] ?? 'B'}`
}

/** Confirm text before deleting trash for good: one named item, or everything, with the dry-run size. */
export const emptyTrashPrompt = (
  name: string | undefined,
  bytes: number,
): { title: string; body: string; confirm: string } =>
  name === undefined
    ? {
        title: 'Empty the trash?',
        body: `Everything in the trash is deleted for good and ${formatBytes(bytes)} is freed. This cannot be undone.`,
        confirm: 'Empty trash',
      }
    : {
        title: `Delete “${name}” now?`,
        body: `It is deleted for good and ${formatBytes(bytes)} is freed. This cannot be undone.`,
        confirm: 'Delete now',
      }
