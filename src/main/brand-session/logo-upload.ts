import { readFile, stat } from 'node:fs/promises'
import { MAX_ASSET_BYTES } from '@shared/brand'
import { sniffLogo } from '../brand/sniff'
import type { BrandSessionStore } from './store'

const MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
} as const

/** A logo file the user chose: checked by its bytes (spec 010), stored as the draft's logo candidate. */
export async function storeLogoUpload(store: BrandSessionStore, id: string, path: string) {
  if ((await stat(path)).size > MAX_ASSET_BYTES) throw new Error('This file is larger than 5 MB.')
  const bytes = await readFile(path)
  const found = sniffLogo(bytes)
  if ('error' in found) throw new Error(found.error)
  const c = await store.addCandidate(id, {
    kind: 'upload',
    ext: found.ext,
    bytes,
    width: found.width,
    height: found.height,
  })
  await store.writeDraft(id, { ...(await store.readDraft(id)), logo: c.id })
  // The renderer draws the bytes it is given (a data address needs no cross-origin access to the media scheme).
  return {
    candidateId: c.id,
    previewUrl: c.previewUrl,
    dataUrl: `data:${MIME[found.ext]};base64,${bytes.toString('base64')}`,
  }
}
