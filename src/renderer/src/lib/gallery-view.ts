import type { GalleryItem } from '@shared/gallery'
import { DESTINATIONS } from '@shared/generation'
import type { Kind } from '@shared/generation'
import type { Version } from '@shared/version'
import { mediaUrl } from './build-view'
import { versionRows } from './versions-view'

const KIND_ORDER: readonly Kind[] = ['video', 'image', 'slider', 'pdf']

/** Filter chips: only kinds that have items (today only video exists). */
export const kindsWithItems = (items: readonly GalleryItem[]): Kind[] =>
  KIND_ORDER.filter((k) => items.some((i) => i.kind === k))

export const filterByKind = (items: readonly GalleryItem[], kind: Kind | 'all'): GalleryItem[] =>
  kind === 'all' ? [...items] : items.filter((i) => i.kind === kind)

export const versionBadge = (item: GalleryItem): string => item.currentVersionId ?? 'No video yet'

/** The destination line under a card title; nothing when the title already is the destination name. */
export const cardSubtitle = (item: GalleryItem): string | undefined => {
  const label = DESTINATIONS.find((d) => d.id === item.destination)?.label ?? item.destination
  return label === item.title ? undefined : label
}

/** "Draft" while the current version is not final; nothing otherwise. */
export const statusTag = (item: GalleryItem): string | undefined =>
  item.stage === 'draft' ? 'Draft' : undefined

export const thumbnailUrl = (item: GalleryItem): string | undefined =>
  item.thumbnail ? mediaUrl(item.id, item.thumbnail) : undefined

/** The delete confirmation. Lists what depends on the item when anything does (ADR 0009). */
export function deletePrompt(item: GalleryItem): {
  title: string
  body: string
  dependents: string[]
} {
  const hasDependents = item.dependents.length > 0
  return {
    title: `Delete "${item.title}"?`,
    body: hasDependents
      ? 'These things depend on it and will lose it. You can undo right after deleting.'
      : 'It moves to the trash. You can undo right after deleting.',
    dependents: item.dependents,
  }
}

/** The banner above an older version's preview. Undefined while the current version is shown. */
export function previewBanner(
  versions: readonly Version[],
  selectedId: string,
): { text: string; canRollBack: boolean } | undefined {
  const row = versionRows(versions).find((r) => r.id === selectedId)
  if (!row || row.isCurrent) return undefined
  return { text: `Previewing ${row.id}`, canRollBack: true }
}

/** Why a new title is not allowed, or undefined when it is. Mirrors the contract (1 to 80 characters). */
export function titleProblem(title: string): string | undefined {
  const length = title.trim().length
  if (length === 0) return 'Give it a name.'
  if (length > 80) return 'Use 80 characters or fewer.'
  return undefined
}

export type GallerySort = 'newest' | 'oldest' | 'az' | 'za'

export const SORT_LABELS: Record<GallerySort, string> = {
  newest: 'Newest',
  oldest: 'Oldest',
  az: 'A to Z',
  za: 'Z to A',
}

/** Items whose title, collection or destination contain the query (case does not matter). A blank query keeps all. */
export function searchItems(items: readonly GalleryItem[], query: string): GalleryItem[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...items]
  return items.filter((i) => {
    const destination = DESTINATIONS.find((d) => d.id === i.destination)?.label ?? i.destination
    return [i.title, i.collectionName ?? '', destination].some((t) => t.toLowerCase().includes(q))
  })
}

/** A sorted copy. Newest and oldest go by creation time. */
export function sortItems(items: readonly GalleryItem[], sort: GallerySort): GalleryItem[] {
  const byTitle = (a: GalleryItem, b: GalleryItem) =>
    a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
  const by: Record<GallerySort, (a: GalleryItem, b: GalleryItem) => number> = {
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
    az: byTitle,
    za: (a, b) => byTitle(b, a),
  }
  return [...items].sort(by[sort])
}
