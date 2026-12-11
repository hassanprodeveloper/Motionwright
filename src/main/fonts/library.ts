import type { FontCandidate } from '@shared/fonts'
import type { ElementService } from '../elements/service'
import { catalogueEntry } from './catalogue'

/** The font files a kit can use: the elements of kind `font` in the library (spec 057). */
export type FontLibrary = {
  list: () => Promise<FontCandidate[]>
  /** The stored file for a family (case does not matter), if any. */
  find: (family: string) => Promise<FontCandidate | undefined>
  /** Stores a file as a font element; a family keeps one file, so an existing one is reused. */
  add: (font: { family: string; ext: string; bytes: Buffer }) => Promise<FontCandidate>
}

const same = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()
const originOf = (family: string): FontCandidate['origin'] =>
  catalogueEntry(family) ? 'catalogue' : 'upload'

export function createFontLibrary(elements: Pick<ElementService, 'list' | 'add'>): FontLibrary {
  const list = async (): Promise<FontCandidate[]> =>
    (await elements.list('font')).map((e) => ({
      id: e.id,
      family: e.name,
      origin: originOf(e.name),
    }))
  const find = async (family: string): Promise<FontCandidate | undefined> =>
    (await list()).find((f) => same(f.family, family))
  return {
    list,
    find,
    add: async ({ family, ext, bytes }) => {
      const kept = await find(family)
      if (kept) return kept
      const batch = await elements.add('font', `${family}.${ext}`, bytes)
      const added = batch.added[0]
      if (!added) throw new Error(batch.rejected[0]?.reason ?? `${family} could not be added.`)
      return { id: added.id, family, origin: originOf(family) }
    },
  }
}
