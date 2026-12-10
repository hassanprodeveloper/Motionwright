import { createReadStream } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import { extname, join, relative, sep } from 'node:path'
import { Readable } from 'node:stream'
import { brandTypeOf, resolveBrandFile } from './serve-brand'
import { resolveSessionFile, sessionTypeOf } from './serve-brand-session'
import { resolveVoiceSampleFile } from './serve-voice'
import { audioTypeOf, imageTypeOf, resolveLibraryFile } from './serve-library'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** The only types served, by extension. A new file type is one line here plus a test (ADR 0016). */
const TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
}
const typeOf = (file: string): string | undefined =>
  TYPES[extname(file).toLowerCase()] ?? audioTypeOf(file)
const notFound = (): Response => new Response(null, { status: 404 })

/** `bytes=a-b`, `bytes=a-` or `bytes=-n` against a file of `size` bytes. Undefined when invalid. */
export function parseRange(
  header: string,
  size: number,
): { start: number; end: number } | undefined {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim())
  if (!m || (m[1] === '' && m[2] === '')) return undefined
  const start = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1])
  const end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1)
  return start <= end ? { start, end } : undefined
}

/**
 * Maps `app-media://<generationId>/versions/...` (.mp4, .jpg or .png) to a real file inside that generation's
 * versions folder, or `.../attachments/<file>` (png, jpg, webp, gif; one level) to its attachments folder (spec 026).
 */
async function resolveFile(root: string, url: URL): Promise<string | undefined> {
  if (!UUID.test(url.hostname)) return undefined
  const segments = url.pathname.split('/').slice(1).map(decodeURIComponent)
  const area = segments[0]
  if ((area !== 'versions' && area !== 'attachments') || segments.length < 2) return undefined
  if (segments.some((s) => s === '' || s === '.' || s === '..' || /[\\/\0]/.test(s)))
    return undefined
  const last = segments.at(-1) ?? ''
  if (area === 'attachments' ? segments.length !== 2 || !imageTypeOf(last) : !typeOf(last))
    return undefined
  try {
    const base = await realpath(join(root, url.hostname.toLowerCase(), area))
    const file = await realpath(join(base, ...segments.slice(1)))
    const inside = relative(base, file)
    return inside && !inside.startsWith('..') && !inside.startsWith(sep) ? file : undefined
  } catch {
    return undefined
  }
}

/**
 * Read-only answer for the `app-media` protocol (ADR 0016): videos under a generation's versions folder,
 * GET and HEAD only, with range support. Anything else is a bare 404 that says nothing about why.
 */
export async function serveMedia(
  root: string,
  request: Request,
  libraryRoot?: string,
  brandRoot?: string,
  sessionRoot?: string,
  toolsDir?: string,
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD')
    return new Response(null, { status: 405 })
  let file: string | undefined
  let isBrand: boolean
  try {
    const url = new URL(request.url)
    isBrand = url.hostname === 'brand'
    file =
      url.hostname === 'voice-sample'
        ? toolsDir && (await resolveVoiceSampleFile(toolsDir, url))
        : url.hostname === 'brand-session'
          ? sessionRoot && (await resolveSessionFile(sessionRoot, url))
          : url.hostname === 'library'
            ? libraryRoot && (await resolveLibraryFile(libraryRoot, url))
            : isBrand
              ? brandRoot && (await resolveBrandFile(brandRoot, url))
              : ((await resolveFile(root, url)) ??
                // Images sent in a brand kit chat live in that session's folder (spec 048).
                (sessionRoot && (await resolveFile(sessionRoot, url))))
  } catch {
    return notFound()
  }
  if (!file) return notFound()
  const { size } = await stat(file)
  const headers = {
    'content-type':
      typeOf(file) ?? imageTypeOf(file) ?? brandTypeOf(file) ?? sessionTypeOf(file) ?? 'video/mp4',
    'accept-ranges': 'bytes',
    // Fonts are fetched cross-origin from the app window; only brand files are open this way.
    ...(isBrand || sessionTypeOf(file)?.startsWith('font/')
      ? { 'access-control-allow-origin': '*' }
      : {}),
  }
  const wanted = request.headers.get('range')
  const range = wanted ? parseRange(wanted, size) : { start: 0, end: size - 1 }
  if (!range)
    return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } })
  const body =
    request.method === 'HEAD' || size === 0
      ? null
      : (Readable.toWeb(createReadStream(file, range)) as ReadableStream)
  return new Response(body, {
    status: wanted ? 206 : 200,
    headers: {
      ...headers,
      'content-length': String(size === 0 ? 0 : range.end - range.start + 1),
      ...(wanted ? { 'content-range': `bytes ${range.start}-${range.end}/${size}` } : {}),
    },
  })
}
