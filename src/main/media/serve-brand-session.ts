import { realpath } from 'node:fs/promises'
import { extname, join, relative, sep } from 'node:path'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** A candidate file is `<uuid>.<ext>`; the index and the `.raster.png` the app keeps for analysis are never served. */
const CANDIDATE = /^[0-9a-f-]{36}\.(png|jpg|webp|svg|ttf|otf|woff2)$/i

const TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff2': 'font/woff2',
}

export const sessionTypeOf = (file: string): string | undefined =>
  TYPES[extname(file).toLowerCase()]

/** `app-media://brand-session/<sessionId>/<file>` to a candidate image inside that session's `candidates` folder (ADR 0016). */
export async function resolveSessionFile(root: string, url: URL): Promise<string | undefined> {
  const segments = url.pathname.split('/').slice(1).map(decodeURIComponent)
  const [id, file] = segments
  if (segments.length !== 2 || !id || !file) return undefined
  if (!UUID.test(id) || !CANDIDATE.test(file)) return undefined
  try {
    const base = await realpath(join(root, id.toLowerCase(), 'candidates'))
    const real = await realpath(join(base, file))
    const inside = relative(base, real)
    return inside && !inside.startsWith('..') && !inside.startsWith(sep) ? real : undefined
  } catch {
    return undefined
  }
}
