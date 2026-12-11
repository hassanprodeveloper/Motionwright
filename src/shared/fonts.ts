import { z } from 'zod'

/** Fonts a brand kit can use (spec 057). A family is usable when installed, embedded in the kit (a font element), or it is refused. */

export const FONT_LICENCES = ['OFL-1.1', 'Apache-2.0', 'UFL-1.0'] as const
export const FontLicence = z.enum(FONT_LICENCES)
export type FontLicence = z.infer<typeof FontLicence>

export const FontCategory = z.enum(['sans-serif', 'serif', 'display', 'handwriting', 'monospace'])
export type FontCategory = z.infer<typeof FontCategory>

/** One family of the catalogue (Fontsource). The id is the Fontsource package id. */
export const FontEntry = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  family: z.string().min(1).max(60),
  category: FontCategory,
  licence: FontLicence,
})
export type FontEntry = z.infer<typeof FontEntry>

export const FontState = z.enum(['installed', 'embedded', 'unusable'])
export type FontState = z.infer<typeof FontState>

/** Where a file font came from: the user's own file, or a catalogue font downloaded into the kit. */
export const FontOrigin = z.enum(['upload', 'catalogue'])
export type FontOrigin = z.infer<typeof FontOrigin>

/** A font file kept in the element library (kind `font`); `id` is the element id. */
export const FontCandidate = z.object({
  id: z.string(),
  family: z.string().min(1).max(60),
  origin: FontOrigin,
})
export type FontCandidate = z.infer<typeof FontCandidate>

/** One font the agent offers in the chat; the Use button sends only `id`. */
export const FontOption = z.object({
  id: z.string().min(1),
  family: z.string().min(1).max(60),
  source: z.enum(['catalogue', 'installed', 'mine']),
  category: FontCategory.optional(),
  licence: FontLicence.optional(),
})
export type FontOption = z.infer<typeof FontOption>

/** The answer to "can this family be used?". `retry` is true when a new try could succeed (offline). */
export const FontCheck = z.object({
  family: z.string(),
  state: FontState,
  origin: FontOrigin.optional(),
  /** The element id of the stored file, when `state` is `embedded`. */
  elementId: z.string().optional(),
  message: z.string().optional(),
  retry: z.boolean().optional(),
})
export type FontCheck = z.infer<typeof FontCheck>

export const MAX_FONT_BYTES = 5 * 1024 * 1024

/** The refusal shown when a family cannot be used. */
export const notInstalledMessage = (family: string): string =>
  `${family} is not installed on this computer. Install it, then press Refresh, or add the font file.`

/** What the agent reads about a font: its state and what that means for the video. */
export const fontStateText = (c: FontCheck): string =>
  c.state === 'installed'
    ? `${c.family}: installed on this computer.`
    : c.state === 'embedded'
      ? `${c.family}: included with the kit (a font file is stored with it).`
      : `${c.family}: refused. ${c.message ?? notInstalledMessage(c.family)}`
