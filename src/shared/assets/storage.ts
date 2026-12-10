import { z } from 'zod'

/** What a byte on disk is counted as (spec 053, replaces spec 016's generation categories). */
export const StorageCategory = z.enum([
  /** session.json, chat.ndjson and other session files. */
  'sessions',
  /** Current versions of outputs. */
  'outputs',
  /** Older versions of outputs. */
  'history',
  /** Images the user sent in chats. */
  'attachments',
  /** The element library. */
  'library',
  'trash',
  /** Downloaded programs under `tools/`. */
  'modules',
  'other',
])
export type StorageCategory = z.infer<typeof StorageCategory>

const Bytes = z.number().int().min(0)

export const VersionUsage = z.object({ id: z.string(), bytes: Bytes, isCurrent: z.boolean() })
export const OutputUsage = z.object({
  id: z.string(),
  title: z.string(),
  current: Bytes,
  history: Bytes,
  versions: z.array(VersionUsage),
})
export const SessionUsage = z.object({
  id: z.string(),
  title: z.string(),
  /** Chat and state files plus attachments. */
  own: Bytes,
  outputs: z.array(OutputUsage),
})
export type SessionUsage = z.infer<typeof SessionUsage>

export const StorageUsage = z.object({
  categories: z.record(StorageCategory, Bytes),
  modules: z.array(z.object({ id: z.string(), bytes: Bytes })),
  sessions: z.array(SessionUsage),
  freeBytes: Bytes,
  /** Folders that could not be read; shown, never an error. */
  unreadable: Bytes,
})
export type StorageUsage = z.infer<typeof StorageUsage>

/** What sits in the trash. `versions` = versions a rollback removed. */
/** `brand-kit`: W5's `brand:delete` puts a kit here; W5's `onRestore('brand-kit')` hook brings it back. */
export const TrashKind = z.enum([
  'session',
  'output',
  'versions',
  'element',
  'collection',
  'brand-kit',
])
export type TrashKind = z.infer<typeof TrashKind>

export const TrashId = z.string().regex(/^[0-9a-z-]{8,80}$/)

export const TrashItem = z.object({
  id: TrashId,
  kind: TrashKind,
  name: z.string(),
  deletedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  bytes: Bytes,
  restorable: z.boolean(),
  /** Why an item cannot come back. */
  reason: z.string().optional(),
})
export type TrashItem = z.infer<typeof TrashItem>

export const ExportProgress = z.object({
  stage: z.enum(['counting', 'writing', 'done', 'cancelled', 'failed']),
  doneFiles: Bytes,
  totalFiles: Bytes,
  error: z.string().optional(),
})
export type ExportProgress = z.infer<typeof ExportProgress>

/** Free space under which the Storage page warns. */
export const LOW_DISK_WARN_BYTES = 5 * 1024 ** 3
/** Free space under which the Storage page shows an error. */
export const LOW_DISK_ERROR_BYTES = 1024 ** 3
/** Days a trash item stays before the sweep removes it (ADR 0009). */
export const TRASH_DAYS = 14
