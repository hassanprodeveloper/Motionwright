import type { FontCheck } from '@shared/fonts'
import { catalogueEntry } from './catalogue'
import { checkFont } from './font-usable'
import { installCatalogueFont } from './install'
import type { FontInfo } from './install'
import type { FontLibrary } from './library'
import type { SystemFonts } from './system-fonts'

type Deps = {
  system: SystemFonts
  library: FontLibrary
  fetchBytes: (url: string) => Promise<Buffer>
  inspect: (bytes: Buffer) => FontInfo
}

/**
 * The one place that decides whether a family may go into a draft (spec 057): the kit font fields, `brand_use_font`
 * and the Use buttons all ask it. `check` only looks; `ensure` also brings a catalogue font into the library.
 */
export type FontGate = ReturnType<typeof createFontGate>

export function createFontGate({ system, library, fetchBytes, inspect }: Deps) {
  const check = (family: string): Promise<FontCheck> =>
    checkFont(family, {
      embedded: (f) => library.find(f),
      isInstalled: system.has,
    })
  return {
    check,
    ensure: async (family: string, brandName: string): Promise<FontCheck> => {
      const found = await check(family)
      const entry = catalogueEntry(family)
      if (found.state !== 'unusable' || !entry) return found
      const got = await installCatalogueFont(entry, brandName, { fetchBytes, inspect })
      if (!got.ok) return { ...found, message: got.error, retry: got.retry }
      const file = await library.add({ family: got.family, ext: got.ext, bytes: got.bytes })
      return { family: got.family, state: 'embedded', origin: 'catalogue', elementId: file.id }
    },
  }
}
