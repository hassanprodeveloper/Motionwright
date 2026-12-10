import type { GalleryFilter, GalleryItem } from '@shared/assets/gallery'
import { OUTPUT_TITLE_MAX } from '@shared/assets/gallery'
import { TRASH_DAYS } from '@shared/assets/storage'
import type { OutputKind } from '@shared/outputs'

export const KIND_ORDER: readonly OutputKind[] = [
  'video',
  'image',
  'logo',
  'pdf',
  'audio',
  'brand-kit',
]

export const OUTPUT_KIND_LABEL: Record<OutputKind, string> = {
  video: 'Video',
  image: 'Image',
  logo: 'Logo',
  pdf: 'PDF',
  audio: 'Audio',
  'brand-kit': 'Brand kit',
}

/** Filter chips: "All" plus only the kinds that have items, in KIND_ORDER, each with its count. */
export const kindChips = (
  items: readonly GalleryItem[],
): { kind: OutputKind | 'all'; label: string; count: number }[] => [
  { kind: 'all', label: 'All', count: items.length },
  ...KIND_ORDER.map((kind) => ({
    kind,
    label: OUTPUT_KIND_LABEL[kind],
    count: items.filter((i) => i.kind === kind).length,
  })).filter((c) => c.count > 0),
]

/** The line under a card title: the session title, and "· 3 versions" when there is more than one. */
export const cardSubtitle = (item: GalleryItem): string =>
  item.versionCount > 1
    ? `${item.sessionTitle} · ${String(item.versionCount)} versions`
    : item.sessionTitle

/** Why a new title is not allowed (1 to 80 characters after trimming), or undefined. */
export const titleProblem = (title: string): string | undefined => {
  const length = title.trim().length
  if (length === 0) return 'The title is empty.'
  if (length > OUTPUT_TITLE_MAX) return `Use ${String(OUTPUT_TITLE_MAX)} characters or fewer.`
  return undefined
}

/** The delete confirmation: moves to the trash for 14 days; names collections it is in. */
export const deletePrompt = (
  item: GalleryItem,
  collectionNames: readonly string[],
): { title: string; body: string } => {
  const where = collectionNames.length
    ? ` It also leaves ${collectionNames.map((n) => `"${n}"`).join(', ')}.`
    : ''
  return {
    title: `Delete "${item.title}"?`,
    body: `It moves to the trash for ${String(TRASH_DAYS)} days with all its versions.${where}`,
  }
}

/** "a, b and c" */
export const listWords = (words: readonly string[]): string =>
  words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1) ?? ''}` : words.join('')

/** The rollback confirmation for the detail view: "Make v1 current? v2 and v3 move to the trash." */
export const rollbackPrompt = (versionIds: readonly string[], to: string): string => {
  const n = (id: string): number => Number(id.slice(1))
  const newer = versionIds.filter((id) => n(id) > n(to))
  const verb = newer.length > 1 ? 'move' : 'moves'
  return `Make ${to} current? ${listWords(newer)} ${verb} to the trash.`
}

/** True when the filter shows a subset (so the empty state says "No outputs match" instead of "No outputs yet"). */
export const isFiltered = (filter: GalleryFilter): boolean =>
  !!filter.kind || !!filter.collectionId || !!filter.sessionId || !!filter.search?.trim()
