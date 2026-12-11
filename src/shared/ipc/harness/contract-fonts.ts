import { z } from 'zod'
import { FontCandidate, FontCheck, FontEntry } from '../../fonts'

const Role = z.enum(['heading', 'body', 'both'])

/** What a choice did: the check of the font, whether the kit saved itself, and one line for the user. */
export const FontUsed = z.object({
  ok: z.boolean(),
  message: z.string(),
  check: FontCheck.optional(),
  saved: z.boolean(),
})
export type FontUsed = z.infer<typeof FontUsed>

/** Font channels (spec 057), spread into the harness contract. */
export const fontsContract = {
  /** Installed families (read in main, cached; `refresh` reads them again), the catalogue, and the library's font files. */
  'fonts:list': {
    input: z.object({ refresh: z.boolean().optional() }),
    output: z.object({
      installed: z.array(z.string()),
      catalogue: z.array(FontEntry),
      mine: z.array(FontCandidate),
    }),
  },
  /**
   * Puts a font into the chat's draft kit after the usable check; a catalogue font is downloaded into the library
   * first. The block buttons send `candidateId`, the kit font fields send `family`. A refusal changes nothing.
   */
  'fonts:use': {
    input: z.object({
      sessionId: z.uuid(),
      role: Role,
      candidateId: z.string().min(1).optional(),
      family: z.string().trim().min(1).max(60).optional(),
    }),
    output: FontUsed,
  },
  /** Opens the file dialog in main (ttf, otf, woff2), stores the file as a font element and uses its family; null when cancelled. */
  'fonts:addFile': {
    input: z.object({ sessionId: z.uuid(), role: Role }),
    output: FontUsed.nullable(),
  },
} as const
