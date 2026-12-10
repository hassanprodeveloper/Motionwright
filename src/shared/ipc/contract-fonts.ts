import { z } from 'zod'
import { DraftView } from '../brand-session'
import { FontCandidate, FontCheck, FontEntry } from '../fonts'

/** Font picker channels (spec 048, task 7), spread into the main contract. */
const Role = z.enum(['heading', 'body'])
const Used = z.object({ view: DraftView, check: FontCheck })

export const fontsContract = {
  /** Installed families (read in main, cached; `refresh` reads them again), the catalogue, and the session's own files. */
  'fonts:list': {
    input: z.object({ id: z.uuid().optional(), refresh: z.boolean().optional() }),
    output: z.object({
      installed: z.array(z.string()),
      catalogue: z.array(FontEntry),
      mine: z.array(FontCandidate),
    }),
  },
  /** Puts a family into the draft after the usable check; a catalogue font is downloaded into the session first. A refusal leaves the draft as it was. */
  'fonts:use': {
    input: z.object({ id: z.uuid(), role: Role, family: z.string().trim().min(1).max(60) }),
    output: Used,
  },
  /** Opens the file dialog in main (ttf, otf, woff2), stores the file and uses its family; null when cancelled. */
  'fonts:addFile': { input: z.object({ id: z.uuid(), role: Role }), output: Used.nullable() },
} as const
