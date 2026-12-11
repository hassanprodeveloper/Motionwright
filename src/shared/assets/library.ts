import { z } from 'zod'
import { Element, ELEMENT_NAME_MAX, ElementKind } from '../elements'

const MB = 1024 * 1024

/**
 * What the library accepts per element kind (spec 053): file extensions (checked against the bytes for
 * images) and the largest file. Fonts and logos are small; videos may be large.
 */
export const IMPORT_RULES: Record<
  ElementKind,
  { extensions: readonly string[]; maxBytes: number }
> = {
  image: { extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'], maxBytes: 25 * MB },
  logo: { extensions: ['svg', 'png'], maxBytes: 5 * MB },
  font: { extensions: ['ttf', 'otf', 'woff2'], maxBytes: 10 * MB },
  voice: { extensions: ['mp3', 'wav', 'm4a', 'ogg', 'flac'], maxBytes: 200 * MB },
  music: { extensions: ['mp3', 'wav', 'm4a', 'ogg', 'flac'], maxBytes: 200 * MB },
  video: { extensions: ['mp4', 'mov', 'webm'], maxBytes: 2048 * MB },
}

/** Longest voice recording and music track, in minutes (kept from spec 008). */
export const MAX_AUDIO_MINUTES: Record<'voice' | 'music', number> = { voice: 15, music: 20 }

/** Element ids in every W7 contract: a UUID for library elements, `pack-<catalogue id>` for voice-pack samples. */
export const ElementId = z.union([z.uuid(), z.string().regex(/^pack-[a-z0-9-]{1,60}$/)])
export type ElementId = z.infer<typeof ElementId>

export const ElementName = z.string().trim().min(1).max(ELEMENT_NAME_MAX)
export const ElementTag = z.string().trim().min(1).max(30)
export const ElementTags = z.array(ElementTag).max(10)

/** An element as the renderer sees it: the record plus its `app-media://element/...` address. */
export const ElementView = Element.extend({
  url: z.string().min(1),
  bytes: z.number().int().min(0),
  /** Audio and video length, when known. */
  seconds: z.number().positive().optional(),
})
export type ElementView = z.infer<typeof ElementView>

export const ImportRejection = z.object({ name: z.string(), reason: z.string() })
export type ImportRejection = z.infer<typeof ImportRejection>

/** What an import returns: nothing is dropped without a reason, and refusals never throw. */
export const ImportBatch = z.object({
  added: z.array(ElementView),
  rejected: z.array(ImportRejection),
})
export type ImportBatch = z.infer<typeof ImportBatch>

export const ElementSearchInput = z.object({
  query: z.string().max(ELEMENT_NAME_MAX),
  kinds: z.array(ElementKind).optional(),
  limit: z.number().int().min(1).max(50).optional(),
})
export type ElementSearchInput = z.infer<typeof ElementSearchInput>

/** How many results the @-mention picker shows by default. */
export const MENTION_RESULTS = 8

/** The result of looking up an `@Name` the agent wrote (Creative Flow rule: never invent, ask when ambiguous). */
export type NameLookup =
  | { status: 'found'; element: Element }
  | { status: 'ambiguous'; candidates: Element[] }
  | { status: 'missing'; suggestions: Element[] }

export const ELEMENT_KIND_LABEL: Record<ElementKind, string> = {
  image: 'Image',
  logo: 'Logo',
  font: 'Font',
  voice: 'Voice',
  music: 'Music',
  video: 'Video',
}
