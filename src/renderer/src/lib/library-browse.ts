import type { MediaEntry } from '@shared/media-library'

export type BrowseSort = 'newest' | 'oldest' | 'az' | 'za'

export const BROWSE_SORT_LABELS: Record<BrowseSort, string> = {
  newest: 'Newest',
  oldest: 'Oldest',
  az: 'A to Z',
  za: 'Z to A',
}

export const byName = (a: string, b: string): number =>
  a.localeCompare(b, undefined, { sensitivity: 'base' })

export type MediaType = 'png' | 'jpeg' | 'webp' | 'gif'
const TYPE_ORDER: readonly MediaType[] = ['png', 'jpeg', 'webp', 'gif']
export const MEDIA_TYPE_LABELS: Record<MediaType, string> = {
  png: 'PNG',
  jpeg: 'JPEG',
  webp: 'WebP',
  gif: 'GIF',
}

const typeOf = (e: Pick<MediaEntry, 'mime'>): MediaType => e.mime.slice(6) as MediaType

/** Entries whose name or image type contain the query (case does not matter). A blank query keeps all. */
export function searchMedia(entries: readonly MediaEntry[], query: string): MediaEntry[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...entries]
  return entries.filter((e) =>
    `${e.name} ${MEDIA_TYPE_LABELS[typeOf(e)]}`.toLowerCase().includes(q),
  )
}

/** A sorted copy; newest and oldest go by import time. */
export function sortMedia(entries: readonly MediaEntry[], sort: BrowseSort): MediaEntry[] {
  const by: Record<BrowseSort, (a: MediaEntry, b: MediaEntry) => number> = {
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
    az: (a, b) => byName(a.name, b.name),
    za: (a, b) => byName(b.name, a.name),
  }
  return [...entries].sort(by[sort])
}

export const mediaTypesWithItems = (entries: readonly MediaEntry[]): MediaType[] =>
  TYPE_ORDER.filter((t) => entries.some((e) => typeOf(e) === t))

export const filterMedia = (
  entries: readonly MediaEntry[],
  type: MediaType | 'all',
): MediaEntry[] => (type === 'all' ? [...entries] : entries.filter((e) => typeOf(e) === type))
