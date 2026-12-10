import type { GalleryFilter, GalleryItem } from '@shared/assets/gallery'
import type { Output } from '@shared/outputs'
import { todo } from '../assets/pending'

/**
 * The preview file of the current version, relative to the output folder: the main file for images and
 * logos (png, jpg, webp, svg), the first `.png` for a pdf, `<vN>/thumb.jpg` for a video (made by the
 * Thumbnailer), nothing for audio and brand kits (their card shows an icon).
 */
export const previewFile = (output: Output): string | undefined => todo('previewFile', output)

/** One Gallery card. An unknown session shows as "Untitled chat". */
export const toGalleryItem = (
  output: Output,
  sessionTitle: string | undefined,
  thumbnailUrl: string | undefined,
): GalleryItem => todo('toGalleryItem', output, sessionTitle, thumbnailUrl)

/** Keeps items matching every given field; search matches title or session title, case-insensitive. */
export const filterItems = (items: readonly GalleryItem[], filter: GalleryFilter): GalleryItem[] =>
  todo('filterItems', items, filter)

/** Newest `updatedAt` first; ties by title. */
export const newestFirst = (items: readonly GalleryItem[]): GalleryItem[] =>
  todo('newestFirst', items)
