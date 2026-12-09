import { z } from 'zod'
import { EntryName } from '../library'
import { MediaBatch, MediaEntry } from '../media-library'

/** Reference media library channels (spec 026), spread into the main contract. */
export const mediaContract = {
  'library:mediaList': { input: z.void(), output: z.array(MediaEntry) },
  /** Opens the native file dialog in main (images, several allowed). */
  'library:mediaImport': { input: z.void(), output: MediaBatch },
  /** Pasted or dropped bytes of one file; main checks the bytes, not the name. */
  'library:mediaAdd': {
    input: z.object({ name: z.string().max(260), data: z.instanceof(Uint8Array) }),
    output: MediaBatch,
  },
  'library:mediaRename': {
    input: z.object({ id: z.uuid(), name: EntryName }),
    output: MediaEntry,
  },
  /** How many chat messages used this image; the copies in those chats stay. */
  'library:mediaUsage': {
    input: z.object({ id: z.uuid() }),
    output: z.object({ count: z.number().int() }),
  },
  'library:mediaDelete': { input: z.object({ id: z.uuid() }), output: z.void() },
} as const
