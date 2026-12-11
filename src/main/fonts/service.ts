import type { FontCandidate, FontEntry } from '@shared/fonts'
import { CATALOGUE } from './catalogue'
import type { SystemFonts } from './system-fonts'

export type FontList = { installed: string[]; catalogue: FontEntry[]; mine: FontCandidate[] }

type Deps = {
  system: SystemFonts
  /** The font files in the library (own files and catalogue fonts already downloaded). */
  mine?: () => Promise<FontCandidate[]>
}

/** What the font picker reads: installed families, the catalogue, and the library's font files. */
export function createFontsService({ system, mine }: Deps) {
  return {
    list: async (refresh?: boolean): Promise<FontList> => ({
      installed: await system.list(refresh),
      catalogue: [...CATALOGUE],
      mine: mine ? await mine() : [],
    }),
  }
}

export type FontsService = ReturnType<typeof createFontsService>
