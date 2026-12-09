import { ATTACH_LIMITS } from '@shared/attachments'
import type { MediaBatch, MediaEntry } from '@shared/media-library'
import { mediaUrl } from '@shared/media-library'
import type { AttachmentView } from '../components/AttachmentThumbs'

export const mediaEmptyLabel =
  'No reference image yet. Add logos, product shots or style references here, then attach them to any chat.'

/** Delete confirmation; the images already sent in chats are copies and stay (spec 026). */
export function mediaDeletePrompt(name: string, count: number): { title: string; body: string } {
  const base = 'It moves to the trash and can be restored.'
  return {
    title: `Delete "${name}"?`,
    body:
      count > 0
        ? `You sent it in ${String(count)} ${count === 1 ? 'message' : 'messages'}. Those chats keep their own copy. ${base}`
        : base,
  }
}

/** Delete confirmation for several images at once; `count` is the summed usage. */
export function mediaBulkDeletePrompt(n: number, count: number): { title: string; body: string } {
  const base = 'They move to the trash and can be restored.'
  return {
    title: `Delete ${String(n)} images?`,
    body:
      count > 0
        ? `They were sent in ${String(count)} ${count === 1 ? 'message' : 'messages'}. Those chats keep their own copy. ${base}`
        : base,
  }
}

/** One line per refused file; the files that did go in are not repeated. */
export const batchProblems = (batch: MediaBatch): string[] => batch.rejected.map((r) => r.reason)

/** Tile for the grid and the lightbox: thumbnail first, the full image when opened. */
export const mediaView = (e: MediaEntry): AttachmentView => ({
  id: e.id,
  name: e.name,
  src: mediaUrl(e.id, e.thumb ?? e.file),
  full: mediaUrl(e.id, e.file),
})

/** "1200 x 800, 340 KB" under a tile. */
export function mediaFacts(e: Pick<MediaEntry, 'width' | 'height' | 'bytes'>): string {
  const size =
    e.bytes >= 1024 * 1024
      ? `${String(Math.round((e.bytes / 1024 / 1024) * 10) / 10)} MB`
      : `${String(Math.max(1, Math.round(e.bytes / 1024)))} KB`
  return `${String(e.width)} x ${String(e.height)}, ${size}`
}

/** How many more images a message can take, and the label of the pick button. */
export function pickState(selected: number, already: number): { room: number; label: string } {
  const room = Math.max(0, ATTACH_LIMITS.maxCount - already)
  return {
    room,
    label:
      selected === 0
        ? 'Choose images'
        : `Attach ${String(selected)} ${selected === 1 ? 'image' : 'images'}`,
  }
}
