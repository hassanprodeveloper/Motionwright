import { readFile } from 'node:fs/promises'
import { ATTACH_LIMITS } from '@shared/attachments'
import type { AttachmentRef } from '@shared/attachments'
import type { ModelImage } from '../../engine/port'
import type { ImageTools } from './store'

/**
 * The bytes the model gets for attached images. An image within the limits goes through byte for byte; a
 * larger one is scaled down for the model only (the stored original is untouched). Throws a plain reason.
 */
export async function loadModelImages(
  images: ImageTools,
  pathOf: (ref: AttachmentRef) => string,
  refs: readonly AttachmentRef[],
): Promise<ModelImage[]> {
  const out: ModelImage[] = []
  for (const ref of refs) {
    const data = await readFile(pathOf(ref)).catch(() => undefined)
    if (!data) throw new Error(`${ref.name} is no longer on disk.`)
    const fits =
      data.length <= ATTACH_LIMITS.modelBytes &&
      Math.max(ref.width, ref.height) <= ATTACH_LIMITS.maxSide
    const sent = fits
      ? { mime: ref.mime, data }
      : images.fit(data, ref.mime, {
          maxBytes: ATTACH_LIMITS.modelBytes,
          maxSide: ATTACH_LIMITS.modelEdge,
        })
    if (!sent) throw new Error(`${ref.name} is too large for Claude and could not be scaled down.`)
    out.push({ mime: sent.mime, base64: sent.data.toString('base64') })
  }
  return out
}
