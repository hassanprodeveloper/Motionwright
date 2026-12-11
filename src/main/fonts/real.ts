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

/** Downloads a catalogue font file. Only the Fontsource address on the CDN is allowed; rejects when offline. */
export async function fetchFontBytes(url: string): Promise<Buffer> {
  if (!url.startsWith(CDN)) throw new Error('Not a catalogue address')
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`Download failed: ${String(res.status)}`)
  return Buffer.from(await res.arrayBuffer())
}
