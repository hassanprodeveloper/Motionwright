import { MAX_FONT_BYTES } from '@shared/fonts'
import type { FontCandidate } from '@shared/fonts'
import { readFontInfo } from './font-info'
import type { FontLibrary } from './library'
import { sniffFont } from './sniff'

/**
 * A font file the user adds (spec 057 AC-8): checked by its bytes, size-capped, family read with fontkit, then kept
 * in the library as a font element. The family comes from the file, never from the name or the model.
 */
export async function addFontFile(
  library: Pick<FontLibrary, 'add'>,
  name: string,
  bytes: Buffer,
): Promise<FontCandidate> {
  if (bytes.length > MAX_FONT_BYTES) throw new Error(`${name} is larger than 5 MB.`)
  const found = sniffFont(bytes)
  if ('error' in found) throw new Error(found.error)
  const read = readFontInfo(bytes)
  if (!read.ok) throw new Error(read.error)
  return library.add({ family: read.info.family, ext: found.ext, bytes })
}
