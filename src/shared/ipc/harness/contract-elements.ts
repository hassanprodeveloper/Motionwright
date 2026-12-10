import { z } from 'zod'
import { ElementKind } from '../../elements'
import { OutputRef, VersionId } from '../../outputs'
import { AttachBatch } from '../../attachments'
import {
  ElementName,
  ElementSearchInput,
  ElementTags,
  ElementView,
  ImportBatch,
} from '../../assets/library'
import { TrashId } from '../../assets/storage'

/** Library ids are UUIDs; voice-pack elements are `pack-<catalogue id>`. */
const ElementId = z.object({ id: z.string().min(1).max(80) })
const Bytes = z.instanceof(Uint8Array)

/**
 * Element library, @-mention search and chat attachments of the harness (spec 053, workstream W7).
 * Replaces `contract-media.ts`, `contract-attachments.ts` and the old `library:*` channels.
 * Refusals of files come back in `rejected`, never as an error.
 */
export const elementsContract = {
  /** Newest first; one kind or all. */
  'elements:list': { input: z.object({ kind: ElementKind.optional() }), output: z.array(ElementView) },
  /** Ranked for the @-mention picker (same ranking as `searchElements`). */
  'elements:search': { input: ElementSearchInput, output: z.array(ElementView) },
  /** Opens the native file dialog in main for this kind (several files allowed). */
  'elements:import': { input: z.object({ kind: ElementKind }), output: ImportBatch },
  /** Dropped or pasted bytes of one file; main checks the bytes, not the name. */
  'elements:add': {
    input: z.object({ kind: ElementKind, name: z.string().max(260), data: Bytes }),
    output: ImportBatch,
  },
  'elements:rename': { input: ElementId.extend({ name: ElementName }), output: ElementView },
  'elements:setTags': { input: ElementId.extend({ tags: ElementTags }), output: ElementView },
  /** How many sent messages mention it; shown before delete (copies made from it stay). */
  'elements:usage': { input: ElementId, output: z.object({ count: z.number().int().min(0) }) },
  /** Moves the element to the trash; restore goes through `storage:trashRestore`. */
  'elements:delete': { input: ElementId, output: z.object({ trashId: TrashId }) },
  /** Copies a version's main file into the library (PRD R7 "outputs they pin"). */
  'elements:pinOutput': {
    input: OutputRef.extend({
      versionId: VersionId.optional(),
      kind: ElementKind,
      name: ElementName.optional(),
    }),
    output: ElementView,
  },

  /** Images staged for the next message of a session; files live in the session folder. */
  'attachments:add': {
    input: z.object({
      sessionId: z.uuid(),
      name: z.string().max(260),
      data: Bytes,
      source: z.enum(['paste', 'drop', 'upload']),
    }),
    output: AttachBatch,
  },
  'attachments:pick': { input: z.object({ sessionId: z.uuid() }), output: AttachBatch },
  /** Copies image or logo elements into the session as attachments. */
  'attachments:fromElements': {
    input: z.object({ sessionId: z.uuid(), elementIds: z.array(z.uuid()).min(1).max(20) }),
    output: AttachBatch,
  },
  /** Removes a staged image; a no-op for one already sent. */
  'attachments:discard': {
    input: z.object({ sessionId: z.uuid(), attachmentId: z.uuid() }),
    output: z.void(),
  },
  /** Saves an attachment to the library as an image element. */
  'attachments:promote': {
    input: z.object({ sessionId: z.uuid(), attachmentId: z.uuid(), name: ElementName.optional() }),
    output: ElementView,
  },
} as const

/** Push events of this domain; the lead spreads them into `harnessEvents` (kernel change request). */
export const elementsEvents = {
  'elements:changed': z.object({ kind: ElementKind.optional() }),
} as const
