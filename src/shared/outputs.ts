import { z } from 'zod'

/** What a session can make (ADR 0023). */
export const OutputKind = z.enum(['video', 'image', 'pdf', 'logo', 'audio', 'brand-kit'])
export type OutputKind = z.infer<typeof OutputKind>

export const VersionId = z.string().regex(/^v[1-9]\d*$/)
export type VersionId = z.infer<typeof VersionId>

export const OutputVersion = z.object({
  id: VersionId,
  createdAt: z.iso.datetime(),
  /** Paths relative to the output folder, for example `v2/thumb.png`. The first one is the main file. */
  files: z.array(z.string().min(1)).min(1),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  seconds: z.number().positive().optional(),
  /** What changed, in a few words. */
  note: z.string().max(200).optional(),
  /** Source files (HTML, SVG, composition) relative to the session folder, so verify and revise can find them. */
  source: z.array(z.string().min(1)).optional(),
})
export type OutputVersion = z.infer<typeof OutputVersion>

/** Saved at `<data>/sessions/<sessionId>/outputs/<id>/output.json`. */
export const Output = z.object({
  id: z.uuid(),
  sessionId: z.uuid(),
  kind: OutputKind,
  title: z.string().trim().min(1).max(80),
  /** Destination preset id when the output targets one (youtube-thumbnail, reels, ...). */
  destination: z.string().optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  current: VersionId,
  /** Highest version number ever given; the next version is `lastVersion + 1`, so numbers are never reused. */
  lastVersion: z.number().int().min(1),
  versions: z.array(OutputVersion).min(1),
  collectionIds: z.array(z.uuid()).default([]),
})
export type Output = z.infer<typeof Output>

export const OutputRef = z.object({ sessionId: z.uuid(), outputId: z.uuid() })
export type OutputRef = z.infer<typeof OutputRef>
