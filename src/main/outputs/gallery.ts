import type { GalleryFilter, GalleryItem } from '@shared/assets/gallery'
import type { Output } from '@shared/outputs'

const PICTURE = /\.(png|jpe?g|webp|svg)$/i

/**
 * The preview file of the current version, relative to the output folder: the main file for images and
 * logos (png, jpg, webp, svg), the first `.png` for a pdf, `<vN>/thumb.jpg` for a video (made by the
 * Thumbnailer), nothing for audio and brand kits (their card shows an icon).
 */
export const previewFile = (output: Output): string | undefined => {
  const version = output.versions.find((v) => v.id === output.current)
  if (!version) return undefined
  switch (output.kind) {
    case 'image':
    case 'logo':
      return version.files.find((f) => PICTURE.test(f))
    case 'pdf':
      return version.files.find((f) => /\.png$/i.test(f))
    case 'video':
      return `${version.id}/thumb.jpg`
    default:
      return undefined
  }
}

export const UNTITLED_CHAT = 'Untitled chat'

/** One Gallery card. An unknown session shows as "Untitled chat". */
export const toGalleryItem = (
  output: Output,
  sessionTitle: string | undefined,
  thumbnailUrl: string | undefined,
): GalleryItem => ({
  sessionId: output.sessionId,
  outputId: output.id,
  kind: output.kind,
  title: output.title,
  sessionTitle: sessionTitle ?? UNTITLED_CHAT,
  ...(output.destination ? { destination: output.destination } : {}),
  createdAt: output.createdAt,
  updatedAt: output.updatedAt,
  current: output.current,
  versionCount: output.versions.length,
  ...(thumbnailUrl ? { thumbnailUrl } : {}),
  collectionIds: output.collectionIds,
})

/** Keeps items matching every given field; search matches title or session title, case-insensitive. */
export const filterItems = (
  items: readonly GalleryItem[],
  filter: GalleryFilter,
): GalleryItem[] => {
  const q = filter.search?.trim().toLowerCase() ?? ''
  return items.filter(
    (i) =>
      (!filter.kind || i.kind === filter.kind) &&
      (!filter.sessionId || i.sessionId === filter.sessionId) &&
      (!filter.collectionId || i.collectionIds.includes(filter.collectionId)) &&
      (!q || i.title.toLowerCase().includes(q) || i.sessionTitle.toLowerCase().includes(q)),
  )
}

/** Newest `updatedAt` first; ties by title. */
export const newestFirst = (items: readonly GalleryItem[]): GalleryItem[] =>
  [...items].sort(
    (a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title),
  )
