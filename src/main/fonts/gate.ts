import type { FontCheck } from '@shared/fonts'
import { catalogueEntry } from './catalogue'
import { checkFont } from './font-usable'
import { installCatalogueFont } from './install'
import type { FontInfo } from './install'
import type { SessionFonts } from './session-fonts'
import type { SystemFonts } from './system-fonts'

type Deps = {
  system: SystemFonts
  store: SessionFonts
  fetchBytes: (url: string) => Promise<Buffer>
  inspect: (bytes: Buffer) => FontInfo
}

/**
 * The one place that decides whether a family may go into a draft (spec 048, task 7): the panel, `propose_kit` and
 * `use_font` all ask it. `check` only looks; `ensure` also brings a catalogue font into the session.
 */
export type FontGate = ReturnType<typeof createFontGate>

export function createFontGate({ system, store, fetchBytes, inspect }: Deps) {
  const check = (sessionId: string, family: string): Promise<FontCheck> =>
    checkFont(family, {
      embedded: (f) => store.find(sessionId, f),
      isInstalled: system.has,
    })
  return {
    check,
    ensure: async (sessionId: string, family: string, brandName: string): Promise<FontCheck> => {
      const found = await check(sessionId, family)
      const entry = catalogueEntry(family)
      if (found.state !== 'unusable' || !entry) return found
      const got = await installCatalogueFont(entry, brandName, { fetchBytes, inspect })
      if (!got.ok) return { ...found, message: got.error, retry: got.retry }
      await store.add(sessionId, {
        family: got.family,
        ext: got.ext,
        origin: 'catalogue',
        bytes: got.bytes,
      })
      return { family: got.family, state: 'embedded', origin: 'catalogue' }
    },
  }
}
