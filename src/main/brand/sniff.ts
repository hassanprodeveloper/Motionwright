/** File type checks by content, never by name (spec 010). Pure functions over the file's bytes. */
export type Sniffed<E extends string> = { ext: E } | { error: string }
export type LogoInfo = { ext: 'png' | 'jpg' | 'webp' | 'svg'; width: number; height: number }

const LOGO_ERROR = 'This is not a logo file. Use a png, jpg, webp or svg image.'
const FONT_ERROR = 'This is not a font file. Use a ttf, otf or woff2 font.'
const SVG_ERROR =
  'This svg has a script or an event handler in it, which is not safe. Export a plain svg.'

const startsWith = (b: Buffer, ...bytes: number[]): boolean => bytes.every((v, i) => b[i] === v)

function jpegSize(b: Buffer): { width: number; height: number } | undefined {
  let i = 2
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return undefined
    const marker = b[i + 1] ?? 0
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) }
    i += 2 + b.readUInt16BE(i + 2)
  }
  return undefined
}

function webpSize(b: Buffer): { width: number; height: number } | undefined {
  const kind = b.toString('ascii', 12, 16)
  if (kind === 'VP8 ')
    return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff }
  if (kind === 'VP8L') {
    const bits = b.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  if (kind === 'VP8X') return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 }
  return undefined
}

function svgInfo(text: string): LogoInfo | { error: string } {
  if (/<script|<foreignObject|\son\w+\s*=|javascript:/i.test(text)) return { error: SVG_ERROR }
  const tag = /<svg\b[^>]*>/i.exec(text)?.[0] ?? ''
  const num = (name: string): number | undefined => {
    const v = new RegExp(`\\s${name}\\s*=\\s*["']\\s*([\\d.]+)`, 'i').exec(tag)?.[1]
    return v ? Math.round(Number(v)) : undefined
  }
  const box = /viewBox\s*=\s*["']\s*[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(tag)
  const width = num('width') ?? (box?.[1] ? Math.round(Number(box[1])) : 512)
  const height = num('height') ?? (box?.[2] ? Math.round(Number(box[2])) : 512)
  return { ext: 'svg', width: Math.max(width, 1), height: Math.max(height, 1) }
}

export function sniffLogo(b: Buffer): LogoInfo | { error: string } {
  if (startsWith(b, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) && b.length >= 24)
    return { ext: 'png', width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
  if (startsWith(b, 0xff, 0xd8, 0xff)) {
    const size = jpegSize(b)
    return size ? { ext: 'jpg', ...size } : { error: LOGO_ERROR }
  }
  if (
    b.toString('ascii', 0, 4) === 'RIFF' &&
    b.toString('ascii', 8, 12) === 'WEBP' &&
    b.length >= 30
  ) {
    const size = webpSize(b)
    return size ? { ext: 'webp', ...size } : { error: LOGO_ERROR }
  }
  const head = b.toString('utf8', startsWith(b, 0xef, 0xbb, 0xbf) ? 3 : 0, 2048)
  if (/<svg\b/i.test(head) && /^\s*(<\?xml|<!--|<!DOCTYPE|<svg)/i.test(head))
    return svgInfo(b.toString('utf8'))
  return { error: LOGO_ERROR }
}

export function sniffFont(b: Buffer): Sniffed<'ttf' | 'otf' | 'woff2'> {
  const tag = b.toString('ascii', 0, 4)
  if (tag === 'wOF2') return { ext: 'woff2' }
  if (tag === 'OTTO') return { ext: 'otf' }
  if (startsWith(b, 0, 1, 0, 0) || tag === 'true') return { ext: 'ttf' }
  return { error: FONT_ERROR }
}
