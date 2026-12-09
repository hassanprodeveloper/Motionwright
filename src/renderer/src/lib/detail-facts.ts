import type { GalleryItem } from '@shared/gallery'
import { DESTINATIONS } from '@shared/generation'
import type { StorageUsage } from '@shared/storage'
import { kindLabel } from './start-view'
import { formatSize } from './storage-view'

export type Fact = { label: string; value: string }

/** Known facts of the generation that are not on the item itself. */
export type ExtraFacts = {
  kit?: string
  bytes?: number
  seconds?: number
  /** ISO time of the newest version. */
  updated?: string
}

/** 75 seconds as "1:15". */
export function formatDuration(seconds: number): string {
  const total = Math.round(seconds)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** Space of one generation (current videos plus history), when the usage is known. */
export function generationBytes(
  usage: Pick<StorageUsage, 'generations'> | null,
  id: string,
): number | undefined {
  const g = usage?.generations.find((x) => x.id === id)
  return g ? g.outputs + g.history : undefined
}

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })

/** The rows of the detail rail, in a fixed order; unknown facts are left out. */
export function detailFacts(item: GalleryItem, extra: ExtraFacts): Fact[] {
  const destination = DESTINATIONS.find((d) => d.id === item.destination)?.label
  const rows: (Fact | false | undefined)[] = [
    { label: 'Kind', value: kindLabel(item.kind) },
    { label: 'Destination', value: destination ?? item.destination },
    extra.kit !== undefined && { label: 'Brand kit', value: extra.kit },
    item.collectionName !== undefined && { label: 'Collection', value: item.collectionName },
    extra.bytes !== undefined && { label: 'Size', value: formatSize(extra.bytes) },
    extra.seconds !== undefined && { label: 'Duration', value: formatDuration(extra.seconds) },
    extra.updated !== undefined && { label: 'Updated', value: formatDate(extra.updated) },
  ]
  return rows.filter((r): r is Fact => !!r)
}
