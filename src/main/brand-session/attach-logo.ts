import type { AttachmentRef } from '@shared/attachments'
import { sniffLogo } from '../brand/sniff'
import type { BrandSessionStore } from './store'

type Deps = {
  store: Pick<BrandSessionStore, 'addCandidate' | 'saveRaster' | 'readDraft' | 'writeDraft'>
  /** The bytes of a staged image. */
  read: (id: string, ref: AttachmentRef) => Promise<Buffer>
  /** A PNG copy for the colour reading (the renderer does this for uploads; main does it for chat images). */
  toPng: (data: Buffer) => Uint8Array | undefined
}

/**
 * Images the user sent in the brand chat become logo candidates (spec 048): the newest one is the draft's logo,
 * and its raster is kept so analyze_logo can read its colours. An image that is not a logo type is only
 * shown to the model.
 */
export function createLogoFromAttachments({ store, read, toPng }: Deps) {
  return async (id: string, refs: readonly AttachmentRef[]): Promise<void> => {
    for (const ref of refs) {
      const bytes = await read(id, ref)
      const found = sniffLogo(bytes)
      if ('error' in found) continue
      const c = await store.addCandidate(id, {
        kind: 'upload',
        ext: found.ext,
        bytes,
        width: found.width,
        height: found.height,
      })
      const raster = found.ext === 'png' ? bytes : toPng(bytes)
      if (raster) await store.saveRaster(id, c.id, raster)
      await store.writeDraft(id, { ...(await store.readDraft(id)), logo: c.id })
    }
  }
}
