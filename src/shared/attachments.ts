import { z } from 'zod'

/** The image types a message may carry. Decided from the file's bytes, never from its name (spec 026). */
export const ImageMime = z.enum(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
export type ImageMime = z.infer<typeof ImageMime>

export const EXTENSION_OF: Record<ImageMime, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

const MB = 1024 * 1024

/** Honest limits (spec 026): what we store, and what the Claude API accepts per image. */
export const ATTACH_LIMITS = {
  /** Images per message. */
  maxCount: 5,
  /** Bytes per stored file. */
  maxBytes: 10 * MB,
  /** Bytes per message, all files together. */
  maxTotalBytes: 25 * MB,
  /** Bytes sent to the model per image: the API limit is 5 MB as base64, so 3.75 MB raw. */
  modelBytes: 3.75 * MB,
  /** Longest edge sent to the model; the API scales larger images down anyway. */
  modelEdge: 1568,
  /** The API refuses an edge over 8000 px. */
  maxSide: 8000,
  thumbEdge: 256,
} as const

export const ATTACH_TYPES_LABEL = 'png, jpeg, webp or gif'

export const AttachmentSource = z.enum(['upload', 'paste', 'drop', 'library'])
export type AttachmentSource = z.infer<typeof AttachmentSource>

/** One image attached to a message. Paths are relative to the generation folder; never shown to the model. */
export const AttachmentRef = z.object({
  id: z.uuid(),
  /** The name the user knows it by (file name or library name). */
  name: z.string().min(1).max(120),
  mime: ImageMime,
  bytes: z.number().int().positive(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  /** `attachments/<id>.<ext>`. */
  file: z.string().min(1),
  /** `attachments/<id>.thumb.jpg`; absent when main could not decode the image. */
  thumb: z.string().min(1).optional(),
  source: AttachmentSource,
  /** The Reference media entry it was copied from. */
  libraryId: z.uuid().optional(),
})
export type AttachmentRef = z.infer<typeof AttachmentRef>

export const AttachRejection = z.object({ name: z.string(), reason: z.string() })
export type AttachRejection = z.infer<typeof AttachRejection>

/** What an add, a pick or a library pick returns: nothing is dropped without a reason. */
export const AttachBatch = z.object({
  added: z.array(AttachmentRef),
  rejected: z.array(AttachRejection),
})
export type AttachBatch = z.infer<typeof AttachBatch>

/** `app-media://` address of an attachment file or thumbnail (ADR 0016 amendment). */
export const attachmentUrl = (generationId: string, relative: string): string =>
  `app-media://${generationId}/${relative.split('/').map(encodeURIComponent).join('/')}`
