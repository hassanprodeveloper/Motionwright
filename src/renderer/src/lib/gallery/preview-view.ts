import type { OutputDetail } from '@shared/assets/gallery'

/** What an output block or the detail view shows for one version. */
export type PreviewModel =
  | { type: 'image' | 'video' | 'audio'; url: string; title: string; versionId: string }
  /** pdf without a page image, brand kit, or a file type the app does not play: an icon and Export. */
  | { type: 'file'; title: string; versionId: string; fileCount: number }
  /** The version was rolled back or the output deleted. */
  | { type: 'removed'; title: string; versionId: string }

const TYPE_OF: Record<string, 'image' | 'video' | 'audio'> = {
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  webp: 'image',
  svg: 'image',
  mp4: 'video',
  webm: 'video',
  wav: 'audio',
  mp3: 'audio',
  m4a: 'audio',
}

const extOf = (url: string): string => /\.([a-z0-9]+)$/i.exec(url)?.[1]?.toLowerCase() ?? ''

/**
 * Chooses the player for a version: by the main file's extension (png/jpg/webp/svg image, mp4/webm video,
 * wav/mp3/m4a audio), a pdf shows its first page image when it has one. Unknown output or version → removed.
 */
export const previewOf = (
  detail: OutputDetail | null | undefined,
  versionId: string,
): PreviewModel => {
  const title = detail?.output.title ?? 'Output'
  const view = detail?.versions.find((v) => v.id === versionId)
  if (!detail || !view) return { type: 'removed', title, versionId }
  const [main = ''] = view.urls
  const type = TYPE_OF[extOf(main)]
  if (type) return { type, url: main, title, versionId }
  const page = detail.output.kind === 'pdf' ? view.urls.find((u) => extOf(u) === 'png') : undefined
  if (page) return { type: 'image', url: page, title, versionId }
  return { type: 'file', title, versionId, fileCount: view.urls.length }
}
