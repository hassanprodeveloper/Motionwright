import { realpath } from 'node:fs/promises'
import { extname, join, relative, sep } from 'node:path'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const LIBRARIES = new Set(['voices', 'music', 'media'])

/** Audio types served from the libraries (ADR 0016 amendment). */
export const AUDIO_TYPES: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.flac': 'audio/flac',
}

/** Image types served from the Reference media library and from a generation's attachments (spec 026). */
export const IMAGE_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

export const imageTypeOf = (file: string): string | undefined =>
  IMAGE_TYPES[extname(file).toLowerCase()]

export const audioTypeOf = (file: string): string | undefined =>
  AUDIO_TYPES[extname(file).toLowerCase()]

/** `app-media://library/<voices|music>/<entryId>/<file>` to a real file inside that entry's folder. */
export async function resolveLibraryFile(root: string, url: URL): Promise<string | undefined> {
  const segments = url.pathname.split('/').slice(1).map(decodeURIComponent)
  const [library, id, file] = segments
  if (segments.length !== 3 || !library || !id || !file) return undefined
  if (!LIBRARIES.has(library) || !UUID.test(id)) return undefined
  if (!(library === 'media' ? imageTypeOf(file) : audioTypeOf(file))) return undefined
  if (/[\\/\0]/.test(file) || file === '.' || file === '..') return undefined
  try {
    const base = await realpath(join(root, library, id.toLowerCase()))
    const real = await realpath(join(base, file))
    const inside = relative(base, real)
    return inside && !inside.startsWith('..') && !inside.startsWith(sep) ? real : undefined
  } catch {
    return undefined
  }
}
