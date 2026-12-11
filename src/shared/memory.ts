import { z } from 'zod'

/** Spec 055: what the agent may do with user memory. */
export const MemoryMode = z.enum(['on', 'read-only', 'off'])
export type MemoryMode = z.infer<typeof MemoryMode>

export const MemoryKind = z.enum(['about-you', 'preference', 'correction', 'fact'])
export type MemoryKind = z.infer<typeof MemoryKind>

export const MEMORY_MAX_COUNT = 200
export const MEMORY_BODY_MAX = 1000
export const MEMORY_TITLE_MAX = 80
/** A title is one line: a line break could forge extra lines in the `<memory>` index. */
const MemoryTitle = z
  .string()
  .trim()
  .min(1)
  .max(MEMORY_TITLE_MAX)
  .refine((t) => !/[\r\n]/.test(t), 'A title cannot contain line breaks')
/** Cap of the `<memory>` bearings section (AC-4). */
export const MEMORY_INDEX_MAX = 3000

/** Where a memory came from: the session and chat block of the user's words. */
export const MemorySource = z.object({ sessionId: z.uuid(), blockId: z.string().optional() })

/** One memory file `<data>/memory/<id>.md` (front matter + body). */
export const Memory = z.object({
  id: z.uuid(),
  title: MemoryTitle,
  kind: MemoryKind,
  body: z.string().trim().min(1).max(MEMORY_BODY_MAX),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  source: MemorySource.optional(),
})
export type Memory = z.infer<typeof Memory>

/** What `memory_save` and the Memory page send: new when `id` is absent. */
export const MemoryDraft = Memory.pick({ title: true, kind: true, body: true }).extend({
  id: z.uuid().optional(),
})
export type MemoryDraft = z.infer<typeof MemoryDraft>
