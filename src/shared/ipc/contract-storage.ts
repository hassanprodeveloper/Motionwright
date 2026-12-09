import { z } from 'zod'
import { ClearHistoryInput, ClearPreview, StorageUsage, TrashItem } from '../storage'

/** Storage and data-control channels (spec 016), spread into the main contract. */
export const storageContract = {
  /** `fresh` skips the 60 second cache, for example when the page opens or after a download. */
  'storage:usage': { input: z.object({ fresh: z.boolean().optional() }), output: StorageUsage },
  /** `dryRun` returns the bytes a real run would free without deleting. */
  'storage:clearCaches': {
    input: z.object({ dryRun: z.boolean() }),
    output: z.object({ bytes: z.number().int().min(0) }),
  },
  'storage:clearHistory': { input: ClearHistoryInput, output: ClearPreview },
  'storage:trashList': { input: z.object({}), output: z.array(TrashItem) },
  'storage:trashRestore': { input: z.object({ trashId: z.string().min(1) }), output: z.void() },
  /** Deletes one item, or everything when `trashId` is absent. */
  'storage:trashEmpty': {
    input: z.object({ trashId: z.string().min(1).optional(), dryRun: z.boolean().optional() }),
    output: z.object({ bytes: z.number().int().min(0) }),
  },
  /** Opens a save dialog in main and writes the zip; progress arrives as `storage:exportProgress`. */
  'storage:export': { input: z.object({}), output: z.object({ saved: z.boolean() }) },
  'storage:exportCancel': { input: z.object({}), output: z.void() },
} as const
