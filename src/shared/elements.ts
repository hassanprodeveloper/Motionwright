import { z } from 'zod'

/** What can be @-mentioned and given to tools as a reference (PRD R7). */
export const ElementKind = z.enum(['image', 'logo', 'font', 'voice', 'music', 'video'])
export type ElementKind = z.infer<typeof ElementKind>

export const ELEMENT_NAME_MAX = 60

/** A library entry, or an output the user pinned to the library. */
export const Element = z.object({
  id: z.string().min(1),
  kind: ElementKind,
  name: z.string().trim().min(1).max(ELEMENT_NAME_MAX),
  /** Path inside the app data folder; served through `app-media://` (ADR 0016). */
  file: z.string().min(1),
  source: z.enum(['upload', 'output', 'pack']),
  /** Length of audio or video elements. */
  seconds: z.number().positive().optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
  createdAt: z.iso.datetime(),
})
export type Element = z.infer<typeof Element>

export const ElementRef = z.object({ id: z.string().min(1), kind: ElementKind })
export type ElementRef = z.infer<typeof ElementRef>

/** A `@name` the user picked in the prompt box; sent with the message. */
export const Mention = ElementRef.extend({ name: z.string().min(1).max(ELEMENT_NAME_MAX) })
export type Mention = z.infer<typeof Mention>

export const MAX_MENTIONS_PER_MESSAGE = 10
