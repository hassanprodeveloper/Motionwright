import { realpath } from 'node:fs/promises'
import { extname, join, relative, sep } from 'node:path'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Logo and font types served from a brand kit's assets folder (ADR 0016 amendment, spec 010). */
const BRAND_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff2': 'font/woff2',
}

export const brandTypeOf = (file: string): string | undefined =>
  BRAND_TYPES[extname(file).toLowerCase()]

/** `app-media://brand/<kitId>/<file>` to a real file inside that kit's `assets` folder. */
export async function resolveBrandFile(root: string, url: URL): Promise<string | undefined> {
  const segments = url.pathname.split('/').slice(1).map(decodeURIComponent)
  const [id, file] = segments
  if (segments.length !== 2 || !id || !file) return undefined
  if (!UUID.test(id) || !brandTypeOf(file)) return undefined
  if (/[\\/\0]/.test(file) || file === '.' || file === '..') return undefined
  try {
    const base = await realpath(join(root, id.toLowerCase(), 'assets'))
    const real = await realpath(join(base, file))
    const inside = relative(base, real)
    return inside && !inside.startsWith('..') && !inside.startsWith(sep) ? real : undefined
  } catch {
    return undefined
  }
}
