import type { OutputDetail } from '@shared/assets/gallery'
import { pending } from '@shared/assets/pending'

/** What an output block or the detail view shows for one version. */
export type PreviewModel =
  | { type: 'image' | 'video' | 'audio'; url: string; title: string; versionId: string }
  /** pdf without a page image, brand kit, or a file type the app does not play: an icon and Export. */
  | { type: 'file'; title: string; versionId: string; fileCount: number }
  /** The version was rolled back or the output deleted. */
  | { type: 'removed'; title: string; versionId: string }

/**
 * Chooses the player for a version: by the main file's extension (png/jpg/webp/svg image, mp4/webm video,
 * wav/mp3/m4a audio), a pdf shows its first page image when it has one. Unknown output or version → removed.
 */
export const previewOf = (
  detail: OutputDetail | null | undefined,
  versionId: string,
): PreviewModel => pending('previewOf', detail, versionId)
