import { z } from 'zod'
import { AttachBatch } from '../attachments'

/** Attachment channels (spec 026), spread into the main contract. Refusals come back in `rejected`, never as an error. */
export const attachmentsContract = {
  /** Pasted, dropped or picked bytes of one file; main checks the bytes, not the name. */
  'attachments:add': {
    input: z.object({
      id: z.uuid(),
      name: z.string().max(260),
      data: z.instanceof(Uint8Array),
      source: z.enum(['paste', 'drop', 'upload']),
    }),
    output: AttachBatch,
  },
  /** Opens the native file dialog in main (images, several allowed). */
  'attachments:pick': { input: z.object({ id: z.uuid() }), output: AttachBatch },
  /** Copies Reference media images into the chat. */
  'attachments:fromLibrary': {
    input: z.object({ id: z.uuid(), mediaIds: z.array(z.uuid()).min(1).max(20) }),
    output: AttachBatch,
  },
  /** Removes an image that was not sent. A no-op for one already in the chat. */
  'attachments:discard': {
    input: z.object({ id: z.uuid(), attachmentId: z.uuid() }),
    output: z.void(),
  },
} as const
