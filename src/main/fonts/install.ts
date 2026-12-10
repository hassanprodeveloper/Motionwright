import { FONT_LICENCES, MAX_FONT_BYTES } from '@shared/fonts'
import type { FontEntry } from '@shared/fonts'
import { sniffFont } from '../brand/sniff'

/** What the parser tells about a font file; the app reads it with fontkit. */
export type FontInfo = { family: string; hasGlyph: (codePoint: number) => boolean }

export type InstallResult =
  | { ok: true; bytes: Buffer; ext: 'woff2'; family: string }
  | { ok: false; error: string; retry: boolean }

type Deps = {
  /** Downloads one address; rejects when offline. */
  fetchBytes: (url: string) => Promise<Buffer>
  /** Reads a font file; throws when it is not a font. */
  inspect: (bytes: Buffer) => FontInfo
}

/** The woff2 file Fontsource serves for a family (latin subset, regular weight). */
export const catalogueUrl = (entry: FontEntry): string =>
  `https://cdn.jsdelivr.net/fontsource/fonts/${entry.id}@latest/latin-400-normal.woff2`

/** The letters of a name that the font must draw (digits, spaces and punctuation do not matter). */
export const lettersOf = (name: string): string[] => [
  ...new Set([...name].filter((c) => /\p{L}/u.test(c))),
]

/**
 * Brings a catalogue font into a kit as a file (spec 048, task 7): licence on the allowlist, size cap, real
 * woff2 by content, readable by fontkit, and a glyph for every letter of the brand name. Offline is a retry.
 */
export async function installCatalogueFont(
  entry: FontEntry,
  brandName: string,
  { fetchBytes, inspect }: Deps,
): Promise<InstallResult> {
  if (!(FONT_LICENCES as readonly string[]).includes(entry.licence))
    return {
      ok: false,
      retry: false,
      error: `${entry.family} has a licence the app does not allow.`,
    }
  let bytes: Buffer
  try {
    bytes = await fetchBytes(catalogueUrl(entry))
  } catch {
    return {
      ok: false,
      retry: true,
      error: `${entry.family} could not be downloaded. Check the internet connection, then press Retry.`,
    }
  }
  if (bytes.length > MAX_FONT_BYTES)
    return { ok: false, retry: false, error: `${entry.family} is larger than 5 MB.` }
  const found = sniffFont(bytes)
  if ('error' in found || found.ext !== 'woff2')
    return { ok: false, retry: true, error: `${entry.family} came back damaged. Press Retry.` }
  let info: FontInfo
  try {
    info = inspect(bytes)
  } catch {
    return { ok: false, retry: true, error: `${entry.family} came back damaged. Press Retry.` }
  }
  const missing = lettersOf(brandName).filter((c) => !info.hasGlyph(c.codePointAt(0) ?? 0))
  if (missing.length > 0)
    return {
      ok: false,
      retry: false,
      error: `${entry.family} has no letter ${missing.slice(0, 3).join(', ')} of the name "${brandName}". Choose another font.`,
    }
  return { ok: true, bytes, ext: 'woff2', family: entry.family }
}
