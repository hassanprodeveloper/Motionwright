import { ATTACH_LIMITS, ATTACH_TYPES_LABEL, ImageMime, attachmentUrl } from '@shared/attachments'
import type { AttachmentRef } from '@shared/attachments'
import type { AttachmentView } from '../components/AttachmentThumbs'

export type FileLike = { name: string; type: string; size: number }

const MB = 1024 * 1024
const EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
}

/** The type of a file: the browser's mime, or the extension when the browser gave none. */
export function typeOfFile(file: FileLike): string {
  if (file.type) return file.type
  return EXT[file.name.split('.').pop()?.toLowerCase() ?? ''] ?? ''
}

/** Why a file cannot be attached, or undefined when it can (main still checks the bytes). */
export function fileProblem(file: FileLike): string | undefined {
  const type = typeOfFile(file)
  if (type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))
    return `${file.name} is a PDF. PDFs cannot be attached yet; use ${ATTACH_TYPES_LABEL}.`
  if (type.startsWith('video/'))
    return `${file.name} is a video. Videos cannot be attached; use ${ATTACH_TYPES_LABEL}.`
  if (!ImageMime.safeParse(type).success)
    return `${file.name} is not a supported image. Use ${ATTACH_TYPES_LABEL}.`
  if (file.size > ATTACH_LIMITS.maxBytes)
    return `${file.name} is larger than ${String(ATTACH_LIMITS.maxBytes / MB)} MB.`
  return undefined
}

/** Splits files into what can go to main and the plain reasons for the rest. Nothing is dropped silently. */
export function screenFiles<T extends FileLike>(
  files: readonly T[],
  already: number,
): { accepted: T[]; problems: string[] } {
  const accepted: T[] = []
  const problems: string[] = []
  for (const f of files) {
    const why = fileProblem(f)
    if (why) problems.push(why)
    else if (already + accepted.length >= ATTACH_LIMITS.maxCount)
      problems.push(
        `${f.name} was not added: at most ${String(ATTACH_LIMITS.maxCount)} images per message.`,
      )
    else accepted.push(f)
  }
  return { accepted, problems }
}

/** Thumbnails for the strip and the bubble: the small preview when main made one, else the image itself. */
export function attachmentViews(
  generationId: string,
  refs: readonly AttachmentRef[] = [],
): AttachmentView[] {
  return refs.map((r) => ({
    id: r.id,
    name: r.name,
    src: attachmentUrl(generationId, r.thumb ?? r.file),
    full: attachmentUrl(generationId, r.file),
  }))
}
