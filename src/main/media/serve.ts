import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { resolveW7File, w7TypeOf } from './serve-harness'
import { resolveOwnVoiceFile, resolveVoiceSampleFile } from './serve-voice'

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

/** The file a URL names, or undefined: W7 hosts (ADR 0024) and voice samples (spec 038). */
async function resolveFile(
  dataDir: string,
  url: URL,
  toolsDir: string | undefined,
): Promise<string | undefined> {
  if (url.hostname === 'own-voice') return resolveOwnVoiceFile(dataDir, url)
  if (url.hostname === 'voice-sample')
    return toolsDir ? resolveVoiceSampleFile(toolsDir, url) : undefined
  return resolveW7File(dataDir, url)
}

/**
 * Read-only answer for the `app-media` protocol (ADR 0016 as amended by ADR 0024): `output`, `element`,
 * `attachment` and `voice-sample` hosts, GET and HEAD only, with range support. Anything else is a bare 404
 * that says nothing about why. `dataDir` is `<userData>/data`; `toolsDir` is `<userData>/tools`. The three
 * slots before `toolsDir` held the removed library, brand and brand-session roots; they are ignored and stay
 * only so existing callers keep their argument positions.
 */
export async function serveMedia(
  dataDir: string,
  request: Request,
  _removedLibrary?: string,
  _removedBrand?: string,
  _removedBrandSession?: string,
  toolsDir?: string,
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD')
    return new Response(null, { status: 405 })
  let file: string | undefined
  let isElement: boolean
  try {
    const url = new URL(request.url)
    isElement = url.hostname === 'element'
    file = await resolveFile(dataDir, url, toolsDir)
  } catch {
    return notFound()
  }
  const type = file ? w7TypeOf(file) : undefined
  if (!file || !type) return notFound()
  const { size } = await stat(file)
  const headers = {
    'content-type': type,
    'accept-ranges': 'bytes',
    // Element fonts are fetched cross-origin from the app window (as brand files were).
    ...(isElement ? { 'access-control-allow-origin': '*' } : {}),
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
