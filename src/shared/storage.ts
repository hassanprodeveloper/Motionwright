import { z } from 'zod'

/** What a byte on disk is counted as (spec 016). */
export const StorageCategory = z.enum([
  'outputs',
  'history',
  'working',
  'libraries',
  'trash',
  'modules',
  'other',
])
export type StorageCategory = z.infer<typeof StorageCategory>

const Bytes = z.number().int().min(0)

export const StorageUsage = z.object({
  categories: z.record(StorageCategory, Bytes),
  /** Space of each module folder under `tools/`. */
  modules: z.array(z.object({ id: z.string(), bytes: Bytes })),
  generations: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      outputs: Bytes,
      history: Bytes,
      /** Space of each version folder (without its thumbnail), in no fixed order. */
      versions: z.array(z.object({ id: z.string(), bytes: Bytes })).optional(),
    }),
  ),
  freeBytes: Bytes,
  /** Folders that could not be read; shown, never an error. */
  unreadable: Bytes,
})
export type StorageUsage = z.infer<typeof StorageUsage>

export const ClearHistoryInput = z.object({
  ids: z.union([z.literal('all'), z.array(z.uuid())]),
  dryRun: z.boolean(),
})
export type ClearHistoryInput = z.infer<typeof ClearHistoryInput>

export const ClearPreview = z.object({
  bytes: Bytes,
  perGeneration: z.array(z.object({ id: z.string(), title: z.string(), bytes: Bytes })),
})
export type ClearPreview = z.infer<typeof ClearPreview>

export const TrashKind = z.enum(['generation', 'version-set', 'library', 'brand-kit', 'collection'])
export type TrashKind = z.infer<typeof TrashKind>

export const TrashItem = z.object({
  id: z.string().min(1),
  kind: TrashKind,
  name: z.string(),
  deletedAt: z.string(),
  expiresAt: z.string(),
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

/** Free space under which the Storage and Home pages warn (spec 016). */
export const LOW_DISK_WARN_BYTES = 5 * 1024 ** 3
/** Free space under which the Storage page shows an error. */
export const LOW_DISK_ERROR_BYTES = 1024 ** 3
/** Days a trash item stays before the sweep removes it. */
export const TRASH_DAYS = 14
