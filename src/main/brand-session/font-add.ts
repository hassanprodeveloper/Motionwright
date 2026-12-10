import { MAX_ASSET_BYTES } from '@shared/brand'
import type { Candidate } from '@shared/brand-session'
import { sniffFont } from '../brand/sniff'
import type { SessionFonts } from '../fonts/session-fonts'
import { readFontInfo } from './font-info'
import type { BrandSessionStore } from './store'

export const MAX_FONT_FILES = 4

/**
 * A font file the user added in the brand chat becomes a font candidate (spec 048, task 6): checked by its bytes
 * (spec 010 `sniffFont`), size-capped, family and category read with fontkit. The draft does not change until
 * the user says which role it is for (the file is also kept in the session font store, which is what the gate checks). The file stays in the session folder; the model sees family and category only.
 */
export async function addFontFile(
  {
    store,
    files,
  }: { store: Pick<BrandSessionStore, 'candidates' | 'addCandidate'>; files?: SessionFonts },
  id: string,
  name: string,
  bytes: Buffer,
): Promise<Candidate> {
  if (bytes.length > MAX_ASSET_BYTES) throw new Error(`${name} is larger than 5 MB.`)
  const found = sniffFont(bytes)
  if ('error' in found) throw new Error(found.error)
  const read = readFontInfo(bytes)
  if (!read.ok) throw new Error(read.error)
  if ((await store.candidates(id)).filter((c) => c.kind === 'font').length >= MAX_FONT_FILES)
    throw new Error(`A draft takes at most ${String(MAX_FONT_FILES)} fonts.`)
  // The same file goes into the font store the usable check and the kit sync read (spec 048, task 7).
  await files?.add(id, { family: read.info.family, ext: found.ext, origin: 'upload', bytes })
  return store.addCandidate(id, { kind: 'font', ext: found.ext, bytes, font: read.info })
}
