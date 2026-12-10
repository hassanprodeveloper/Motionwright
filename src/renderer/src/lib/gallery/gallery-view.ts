import type { GalleryFilter, GalleryItem } from '@shared/assets/gallery'
import type { OutputKind } from '@shared/outputs'
import { pending } from '@shared/assets/pending'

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
): { kind: OutputKind | 'all'; label: string; count: number }[] => pending('kindChips', items)

/** The line under a card title: the session title, and "· 3 versions" when there is more than one. */
export const cardSubtitle = (item: GalleryItem): string => pending('cardSubtitle', item)

/** Why a new title is not allowed (1 to 80 characters after trimming), or undefined. */
export const titleProblem = (title: string): string | undefined => pending('titleProblem', title)

/** The delete confirmation: moves to the trash for 14 days; names collections it is in. */
export const deletePrompt = (
  item: GalleryItem,
  collectionNames: readonly string[],
): { title: string; body: string } => pending('deletePrompt', item, collectionNames)

/** The rollback confirmation for the detail view: "Make v1 current? v2 and v3 move to the trash." */
export const rollbackPrompt = (versionIds: readonly string[], to: string): string =>
  pending('rollbackPrompt', versionIds, to)

/** True when the filter shows a subset (so the empty state says "No outputs match" instead of "No outputs yet"). */
export const isFiltered = (filter: GalleryFilter): boolean => pending('isFiltered', filter)
