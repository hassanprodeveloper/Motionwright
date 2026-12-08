import { mediaOf } from '@shared/still'
import type { Media } from '@shared/still'
import type { Version } from '@shared/version'

export type Preview = { media: Media; file: string; files?: string[] }

/** What the Gallery shows for a version: the video, the image, or the preview images (never the PDF itself). */
export function previewOf(v: Version): Preview {
  const media = mediaOf(v)
  if (media === 'video') return { media, file: v.outputFile ?? v.draftFile }
  if (media === 'image') return { media, file: v.draftFile }
  const files = v.outputFiles?.length ? v.outputFiles : [v.draftFile]
  return { media, file: files[0] ?? v.draftFile, files }
}
