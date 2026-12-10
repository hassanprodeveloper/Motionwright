import type { FontCandidate, FontEntry } from '@shared/fonts'
import { CATALOGUE } from './catalogue'
import type { SystemFonts } from './system-fonts'

export type FontList = { installed: string[]; catalogue: FontEntry[]; mine: FontCandidate[] }

type Deps = {
  system: SystemFonts
  /** The font files kept with a brand session (own files and catalogue fonts already downloaded). */
  mine?: (sessionId: string) => Promise<FontCandidate[]>
}

/** What the font picker reads: installed families, the catalogue, and the session's own files. */
export function createFontsService({ system, mine }: Deps) {
  return {
    list: async (sessionId?: string, refresh?: boolean): Promise<FontList> => ({
      installed: await system.list(refresh),
      catalogue: [...CATALOGUE],
      mine: sessionId && mine ? await mine(sessionId) : [],
    }),
  }
}

export type FontsService = ReturnType<typeof createFontsService>
