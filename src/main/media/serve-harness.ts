import { realpath } from 'node:fs/promises'
import { extname, join, relative, sep } from 'node:path'
import { ElementKind } from '@shared/elements'

/**
 * Extensions the `app-media` protocol may serve for W7 files (ADR 0024).
 * Never `.json`, `.ndjson`, `.html` or `.pdf` (PDFs leave only through export).
 */
export const OUTPUT_EXTENSIONS = [
  '.mp4',
  '.webm',
  '.png',
  '.jpg',
  '.webp',
  '.svg',
  '.wav',
  '.mp3',
  '.m4a',
]
export const ELEMENT_EXTENSIONS = [
  ...['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'],
  ...['.ttf', '.otf', '.woff2'],
  ...['.mp3', '.wav', '.m4a', '.ogg', '.flac', '.mp4', '.mov', '.webm'],
]
export const PROGRESS_EXTENSIONS = ['.png', '.jpg']
export const ATTACHMENT_EXTENSIONS = ['.png', '.jpg', '.webp', '.gif']

const TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.flac': 'audio/flac',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff2': 'font/woff2',
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const VERSION = /^v[1-9]\d*$/

const badSegment = (s: string): boolean => s === '' || s === '.' || s === '..' || /[\\/\0]/.test(s)

const allowed = (file: string, extensions: readonly string[]): boolean =>
  extensions.includes(extname(file).toLowerCase())

/** `parts` inside `base` when its real path (symlinks resolved) stays inside the real `base`; else undefined. */
async function jailed(base: string, parts: string[]): Promise<string | undefined> {
  try {
    const root = await realpath(base)
    const file = await realpath(join(root, ...parts))
    const inside = relative(root, file)
    return inside && !inside.startsWith('..') && !inside.startsWith(sep)
      ? join(base, ...parts)
      : undefined
  } catch {
    return undefined
  }
}

async function elementFile(dataDir: string, id: string, file: string): Promise<string | undefined> {
  for (const kind of ElementKind.options) {
    const found = await jailed(join(dataDir, 'library', kind, id.toLowerCase()), [file])
    if (found) return found
  }
  return undefined
}

/**
 * Maps a W7 `app-media://` URL to a real file, or undefined (the handler answers a bare 404):
 * - `output/<sid>/<oid>/v<n>/<file…>` under `<data>/sessions/<sid>/outputs/<oid>/v<n>/`
 * - `element/<id>/<file>` (one plain name) under `<data>/library/<kind>/<id>/`, not `element.json`
 * - `progress/<sid>/<file>` (one plain name, png or jpg) under `<data>/sessions/<sid>/progress/` (spec 062)
 * - `attachment/<sid>/<file>` (one plain name) under `<data>/sessions/<sid>/attachments/`
 * Ids must be UUIDs. Rejects `..`, `.`, empty segments, encoded separators, NUL, other extensions and any
 * real path (symlinks resolved) outside the jail folder. Wired into `serve.ts` in Phase 1 (ADR 0024).
 */
export const resolveW7File = async (dataDir: string, url: URL): Promise<string | undefined> => {
  let segments: string[]
  try {
    segments = url.pathname.split('/').slice(1).map(decodeURIComponent)
  } catch {
    return undefined
  }
  if (segments.some(badSegment)) return undefined
  const last = segments.at(-1) ?? ''
  if (url.hostname === 'output') {
    const [sid = '', oid = '', version = '', ...rest] = segments
    if (!UUID.test(sid) || !UUID.test(oid) || !VERSION.test(version) || rest.length === 0)
      return undefined
    if (!allowed(last, OUTPUT_EXTENSIONS)) return undefined
    const base = join(dataDir, 'sessions', sid.toLowerCase(), 'outputs', oid.toLowerCase(), version)
    return jailed(base, rest)
  }
  if (url.hostname === 'element') {
    const [id = '', file = ''] = segments
    if (segments.length !== 2 || !UUID.test(id) || !allowed(file, ELEMENT_EXTENSIONS))
      return undefined
    return elementFile(dataDir, id, file)
  }
  if (url.hostname === 'attachment') {
    const [sid = '', file = ''] = segments
    if (segments.length !== 2 || !UUID.test(sid) || !allowed(file, ATTACHMENT_EXTENSIONS))
      return undefined
    return jailed(join(dataDir, 'sessions', sid.toLowerCase(), 'attachments'), [file])
  }
  if (url.hostname === 'progress') {
    const [sid = '', file = ''] = segments
    if (segments.length !== 2 || !UUID.test(sid) || !allowed(file, PROGRESS_EXTENSIONS))
      return undefined
    return jailed(join(dataDir, 'sessions', sid.toLowerCase(), 'progress'), [file])
  }
  return undefined
}

/** Content type by extension for the files above, or undefined. Fonts get `font/*`, svg `image/svg+xml`. */
export const w7TypeOf = (file: string): string | undefined => TYPES[extname(file).toLowerCase()]
