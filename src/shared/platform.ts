import { z } from 'zod'
import { DestinationId } from './presets/schema'

/** A rule taken from an official help page. Only these are stated to the user as platform rules (spec 017). */
export const Fact = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  url: z.url(),
  page: z.string().min(1),
  /** Day the page was fetched, so a later review can re-check it. */
  fetched: z.iso.date(),
})
export type Fact = z.infer<typeof Fact>

/** `resources/platforms/<id>/pack.json`. Text is adapted from a pinned commit (ADR 0003, 0005, 0018). */
export const PlatformPack = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z.string().min(1),
  destinations: z.array(DestinationId).min(1),
  licence: z.string().min(1),
  source: z.object({ repo: z.url(), commit: z.string().regex(/^[0-9a-f]{40}$/) }),
  files: z.array(
    z.object({ path: z.string().min(1), origin: z.string().min(1), licence: z.string().min(1) }),
  ),
})
export type PlatformPack = z.infer<typeof PlatformPack>

/** Longest guide that is added to the agent's context. */
export const MAX_PLATFORM_GUIDE_CHARS = 3500

export const Issue = z.object({
  field: z.enum(['title', 'description', 'chapters']),
  severity: z.enum(['error', 'warning']),
  message: z.string().min(1),
  /** The official page the rule comes from. */
  source: z.string().min(1),
})
export type Issue = z.infer<typeof Issue>

export const ChapterInput = z.object({ time: z.string().trim().min(1), title: z.string() })
export type ChapterInput = z.infer<typeof ChapterInput>
