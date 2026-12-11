import { z } from 'zod'
import { Memory, MemoryDraft } from '../../memory'

const id = z.uuid()

/**
 * IPC channels of the `memory` domain (spec 055). The Memory page lists, edits and deletes; the chat notice
 * calls `memory:undo`; the chat header toggles `memory:setChatOff`. Saving new memories is the agent's job.
 */
export const memoryContract = {
  /** Newest updated first. A broken file is listed in `problems`, not thrown. */
  'memory:list': {
    input: z.void(),
    output: z.object({
      memories: z.array(Memory),
      problems: z.array(z.object({ file: z.string(), reason: z.string() })),
    }),
  },
  'memory:get': { input: z.object({ id }), output: Memory.nullable() },
  /** The user edits title, body and kind of one memory. */
  'memory:update': { input: MemoryDraft.required({ id: true }), output: Memory },
  /** `deleted` is false when the memory does not exist. */
  'memory:delete': { input: z.object({ id }), output: z.object({ deleted: z.boolean() }) },
  /** Deletes every memory (the page asks first). */
  'memory:clear': { input: z.void(), output: z.object({ count: z.number().int().min(0) }) },
  /** Resolves the Undo of a chat notice; single use. */
  'memory:undo': {
    input: z.object({ token: z.string().min(1).max(64) }),
    output: z.discriminatedUnion('ok', [
      z.object({ ok: z.literal(true), text: z.string() }),
      z.object({ ok: z.literal(false), reason: z.string() }),
    ]),
  },
  /** "Don't use memory in this chat" (spec 055 AC-12); applies from the next turn. */
  'memory:setChatOff': {
    input: z.object({ sessionId: id, off: z.boolean() }),
    output: z.void(),
  },
} as const
