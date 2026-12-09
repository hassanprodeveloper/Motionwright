import type { TrashKind } from '@shared/storage'

export type TrashName = {
  kind: Exclude<TrashKind, 'version-set'>
  deletedAt: Date
  /** Generation, library entry or brand kit id. */
  id: string
  library?: 'voices' | 'music' | 'media'
}

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const STAMP = '\\d{4}-\\d\\d-\\d\\dT\\d\\d-\\d\\d-\\d\\d-\\d{3}Z'

/** `2026-12-01T10-20-30-456Z` (a colon-free ISO time used in trash folder names) to a date. */
export function stampToDate(stamp: string): Date | undefined {
  if (!new RegExp(`^${STAMP}$`).test(stamp)) return undefined
  return new Date(stamp.replace(/T(\d\d)-(\d\d)-(\d\d)-(\d{3})Z$/, 'T$1:$2:$3.$4Z'))
}

/**
 * Reads a folder name in `data/trash/`: `<generation id>-<stamp>`, `library-<name>-<id>-<ms>` or
 * `brand-<id>-<ms>` or `collection-<id>-<ms>` (the names `generations/trash.ts`, `library/store.ts` and `brand/store.ts` write).
 */
export function parseTrashName(name: string): TrashName | undefined {
  const generation = new RegExp(`^(${UUID})-(${STAMP})$`, 'i').exec(name)
  if (generation?.[1] && generation[2]) {
    const deletedAt = stampToDate(generation[2])
    return deletedAt ? { kind: 'generation', deletedAt, id: generation[1] } : undefined
  }
  const library = new RegExp(`^library-(voices|music|media)-(${UUID})-(\\d+)$`, 'i').exec(name)
  if (library?.[1] && library[2] && library[3])
    return {
      kind: 'library',
      deletedAt: new Date(Number(library[3])),
      id: library[2],
      library: library[1] === 'music' ? 'music' : library[1] === 'media' ? 'media' : 'voices',
    }
  const brand = new RegExp(`^brand-(${UUID})-(\\d+)$`, 'i').exec(name)
  if (brand?.[1] && brand[2])
    return { kind: 'brand-kit', deletedAt: new Date(Number(brand[2])), id: brand[1] }
  const collection = new RegExp(`^collection-(${UUID})-(\\d+)$`, 'i').exec(name)
  if (collection?.[1] && collection[2])
    return { kind: 'collection', deletedAt: new Date(Number(collection[2])), id: collection[1] }
  return undefined
}
