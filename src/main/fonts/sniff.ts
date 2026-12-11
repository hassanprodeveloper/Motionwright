export type FontSniff = { ext: 'ttf' | 'otf' | 'woff2' } | { error: string }

export const FONT_ERROR = 'That file is not a ttf, otf or woff2 font.'

/** The font type from the first bytes; the file name and claimed type are never trusted. */
export function sniffFont(b: Buffer): FontSniff {
  const tag = b.toString('ascii', 0, 4)
  if (tag === 'wOF2') return { ext: 'woff2' }
  if (tag === 'OTTO') return { ext: 'otf' }
  if (b.length >= 4 && b[0] === 0 && b[1] === 1 && b[2] === 0 && b[3] === 0) return { ext: 'ttf' }
  if (tag === 'true') return { ext: 'ttf' }
  return { error: FONT_ERROR }
}
