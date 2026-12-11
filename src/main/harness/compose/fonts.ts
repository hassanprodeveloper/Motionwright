import type { ElementService } from '../../elements/service'
import { createFontGate } from '../../fonts/gate'
import { createFontLibrary } from '../../fonts/library'
import type { FontLibrary } from '../../fonts/library'
import { fetchFontBytes, inspectFont, readSystemFonts } from '../../fonts/real'
import { createFontsService } from '../../fonts/service'
import { createSystemFonts } from '../../fonts/system-fonts'
import type { FontInfo } from '../../fonts/install'
import type { BrandPorts } from '../../tools/packs/brand-kit'

/** Test seams: the network, the system font list and the font parser are replaced by fakes. */
export type FontPorts = {
  readSystem?: () => Promise<readonly string[]>
  fetchBytes?: (url: string) => Promise<Buffer>
  inspect?: (bytes: Buffer) => FontInfo
}

/**
 * The font pieces (spec 057): system font list, library over the font elements, the usable gate and the list
 * service. The element service is built later (it needs the job queue, which needs the packs), so it is reached
 * through `elements()` at call time.
 */
export function composeFonts(ports: FontPorts | undefined, elements: () => ElementService) {
  const system = createSystemFonts(ports?.readSystem ?? readSystemFonts)
  const library: FontLibrary = {
    list: () => createFontLibrary(elements()).list(),
    find: (family) => createFontLibrary(elements()).find(family),
    add: (font) => createFontLibrary(elements()).add(font),
  }
  const gate = createFontGate({
    system,
    library,
    fetchBytes: ports?.fetchBytes ?? fetchFontBytes,
    inspect: ports?.inspect ?? inspectFont,
  })
  const service = createFontsService({ system, mine: () => library.list() })
  const brandPorts: BrandPorts = { gate, system, library }
  return { system, library, gate, service, brandPorts }
}

export type Fonts = ReturnType<typeof composeFonts>
