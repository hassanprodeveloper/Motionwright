import { z } from 'zod'
import { AttachRejection, ImageMime } from './attachments'
import { EntryName } from './library'

/** One image of the Reference media library (spec 026). Files live in `<data>/libraries/media/<id>/`. */
export const MediaEntry = z.object({
  id: z.uuid(),
  name: EntryName,
  /** `image.<ext>`, a plain file name. */
  file: z.string().min(1),
  /** `thumb.jpg`; absent when main could not decode the image. */
  thumb: z.string().min(1).optional(),
  mime: ImageMime,
  bytes: z.number().int().positive(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  createdAt: z.string(),
})
export type MediaEntry = z.infer<typeof MediaEntry>

export const MediaBatch = z.object({
  added: z.array(MediaEntry),
  rejected: z.array(AttachRejection),
})
export type MediaBatch = z.infer<typeof MediaBatch>

/** `app-media://` address of a library image or its thumbnail (ADR 0016 amendment). */
export const mediaUrl = (id: string, file: string): string =>
  `app-media://library/media/${id}/${encodeURIComponent(file)}`
