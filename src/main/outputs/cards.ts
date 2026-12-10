import { join } from 'node:path'
import { outputMediaUrl } from '@shared/assets/media-url'
import type { GalleryItem, OutputDetail, VersionView } from '@shared/assets/gallery'
import { OUTPUT_TITLE_MAX } from '@shared/assets/gallery'
import type { Output } from '@shared/outputs'
import { exists, sizeOf } from '../assets/disk'
import { previewFile, toGalleryItem } from './gallery'
import type { OutputFiles } from './store'

export type Thumbnailer = (video: string, target: string, seconds?: number) => Promise<boolean>

/** The preview URL of a card: video versions get their thumbnail made once; a missing file shows none. */
export async function thumbnailUrlOf(
  store: Pick<OutputFiles, 'absolutePath'>,
  thumbnailer: Thumbnailer,
  output: Output,
): Promise<string | undefined> {
  const preview = previewFile(output)
  if (!preview) return undefined
  const path = store.absolutePath(output.sessionId, output.id, preview)
  if (output.kind === 'video') {
    const version = output.versions.find((v) => v.id === output.current)
    const main = version?.files[0]
    if (!version || !main) return undefined
    const video = store.absolutePath(output.sessionId, output.id, main)
    if (!(await thumbnailer(video, path, version.seconds))) return undefined
  } else if (!(await exists(path))) return undefined
  return outputMediaUrl(output.sessionId, output.id, preview)
}

/** One card with its session title and preview. */
export const cardOf = async (
  store: Pick<OutputFiles, 'absolutePath'>,
  thumbnailer: Thumbnailer,
  output: Output,
  titles: Map<string, string>,
): Promise<GalleryItem> =>
  toGalleryItem(
    output,
    titles.get(output.sessionId),
    await thumbnailUrlOf(store, thumbnailer, output),
  )

/** The detail view: every version newest first, with addresses and sizes. */
export async function detailOf(
  store: Pick<OutputFiles, 'folder'>,
  output: Output,
): Promise<OutputDetail> {
  const dir = store.folder(output.sessionId, output.id)
  const versions: VersionView[] = await Promise.all(
    [...output.versions].reverse().map(async (v) => ({
      id: v.id,
      createdAt: v.createdAt,
      ...(v.note ? { note: v.note } : {}),
      isCurrent: v.id === output.current,
      urls: v.files.map((f) => outputMediaUrl(output.sessionId, output.id, f)),
      bytes: await sizeOf(join(dir, v.id)),
    })),
  )
  return { output, versions }
}

/** The trimmed title, or a plain error (AC-9). */
export function checkTitle(title: string): string {
  const trimmed = title.trim()
  if (!trimmed) throw new Error('The title is empty.')
  if (trimmed.length > OUTPUT_TITLE_MAX)
    throw new Error(`A title can have at most ${String(OUTPUT_TITLE_MAX)} characters.`)
  return trimmed
}

export const BUSY = 'Wait for the current work to finish in this chat, then try again.'
