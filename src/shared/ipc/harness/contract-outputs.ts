import { z } from 'zod'
import { Output, OutputRef, VersionId } from '../../outputs'
import { ActivityFilter, ActivityRun } from '../../assets/activity'
import {
  Collection,
  CollectionMembers,
  CollectionName,
  CollectionSummary,
  ItemsChoice,
} from '../../assets/collections'
import {
  GalleryFilter,
  GalleryItem,
  OutputDetail,
  OutputsChanged,
  RenameOutputInput,
} from '../../assets/gallery'
import { ExportProgress, StorageUsage, TrashId, TrashItem } from '../../assets/storage'

const Bytes = z.object({ bytes: z.number().int().min(0) })
const Saved = z.object({ saved: z.boolean() })

/**
 * Outputs, collections, storage and activity channels of the harness (spec 053, workstream W7).
 * Replaces `contract-collections.ts`, `contract-storage.ts`, `contract-activity.ts` and the old
 * `gallery:*` / `versions:*` channels of `contract.ts`.
 */
export const outputsContract = {
  /** Outputs across all sessions, newest `updatedAt` first, filtered (PRD R8). */
  'outputs:list': { input: GalleryFilter, output: z.array(GalleryItem) },
  'outputs:get': { input: OutputRef, output: OutputDetail.nullable() },
  'outputs:rename': { input: RenameOutputInput, output: GalleryItem },
  /** Opens a save (or folder) dialog in main and copies the files. The renderer never sees paths. */
  'outputs:export': { input: OutputRef.extend({ versionId: VersionId.optional() }), output: Saved },
  /** Moves the output folder to the trash. Refused while its session works. */
  'outputs:delete': { input: OutputRef, output: z.object({ trashId: TrashId }) },
  'outputs:restore': { input: z.object({ trashId: TrashId }), output: GalleryItem },
  /** Makes `to` current; newer versions go to the trash and their chat blocks show as removed. */
  'outputs:rollback': { input: OutputRef.extend({ to: VersionId }), output: Output },

  'collections:list': { input: z.void(), output: z.array(CollectionSummary) },
  'collections:create': { input: z.object({ name: CollectionName }), output: Collection },
  'collections:rename': {
    input: z.object({ id: z.uuid(), name: CollectionName }),
    output: Collection,
  },
  /** `items` says whether its outputs stay (and only leave the collection) or go to the trash too. */
  'collections:delete': {
    input: z.object({ id: z.uuid(), items: ItemsChoice }),
    output: z.object({ trashId: TrashId }),
  },
  'collections:addOutputs': { input: CollectionMembers, output: z.void() },
  'collections:removeOutputs': { input: CollectionMembers, output: z.void() },

  /** `fresh` skips the 60 second cache, for example when the page opens. */
  'storage:usage': { input: z.object({ fresh: z.boolean().optional() }), output: StorageUsage },
  /** Expired items are swept before listing. */
  'storage:trashList': { input: z.void(), output: z.array(TrashItem) },
  /** Restores any trash item (session, output, versions, element, collection). */
  'storage:trashRestore': { input: z.object({ trashId: TrashId }), output: z.void() },
  /** Deletes one item, or everything when `trashId` is absent. `dryRun` only measures. */
  'storage:trashEmpty': {
    input: z.object({ trashId: TrashId.optional(), dryRun: z.boolean().optional() }),
    output: Bytes,
  },
  /** Save dialog in main, then one zip of the data folder; progress on `storage:exportProgress`. */
  'storage:export': { input: z.void(), output: Saved },
  'storage:exportCancel': { input: z.void(), output: z.void() },

  /** Turns and jobs across sessions (or one session), newest first, at most ACTIVITY_LIMIT. */
  'activity:list': { input: ActivityFilter, output: z.array(ActivityRun) },
} as const

/** Push events of this domain; the lead spreads them into `harnessEvents` (kernel change request). */
export const outputsEvents = {
  'outputs:changed': OutputsChanged,
  'storage:exportProgress': ExportProgress,
} as const
