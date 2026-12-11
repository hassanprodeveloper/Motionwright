import { getFonts } from 'font-list'
import { create } from 'fontkit'
import type { FontInfo } from './install'

/** The installed font families of this computer (macOS, Windows and Linux are handled by `font-list`). */
export const readSystemFonts = (): Promise<string[]> => getFonts({ disableQuoting: true })

/** Reads a font file with fontkit (ttf, otf, woff2): its family name and which characters it can draw. */
export function inspectFont(bytes: Buffer): FontInfo {
  const parsed = create(bytes)
  const font = 'fonts' in parsed ? parsed.fonts[0] : parsed
  if (!font?.familyName) throw new Error('No family name')
  return { family: font.familyName, hasGlyph: (cp) => font.hasGlyphForCodePoint(cp) }
}

const CDN = 'https://cdn.jsdelivr.net/fontsource/fonts/'

const MAX_FONT_BYTES = 5 * 1024 * 1024

/** Downloads a catalogue font file. Only the Fontsource address on the CDN is allowed, no redirects, at most 5 MB. */
export async function fetchFontBytes(url: string): Promise<Buffer> {
  if (!url.startsWith(CDN)) throw new Error('Not a catalogue address')
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000), redirect: 'error' })
  if (!res.ok) throw new Error(`Download failed: ${String(res.status)}`)
  const tooBig = new Error('That font file is too big')
  if (Number(res.headers.get('content-length')) > MAX_FONT_BYTES) throw tooBig
  if (!res.body) throw new Error('Download failed: empty')
  const chunks: Uint8Array[] = []
  let total = 0
  const reader = res.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > MAX_FONT_BYTES) {
      await reader.cancel()
      throw tooBig
    }
    chunks.push(value)
  }
  return Buffer.concat(chunks)
}
