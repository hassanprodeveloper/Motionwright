import { readFile } from 'node:fs/promises'

export type PixelSize = { width: number; height: number }

const png = (b: Buffer): PixelSize | undefined =>
  b.toString('ascii', 1, 4) === 'PNG' && b.length >= 24
    ? { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
    : undefined

const gif = (b: Buffer): PixelSize | undefined =>
  b.toString('ascii', 0, 3) === 'GIF' && b.length >= 10
    ? { width: b.readUInt16LE(6), height: b.readUInt16LE(8) }
    : undefined

function jpeg(b: Buffer): PixelSize | undefined {
  if (b[0] !== 0xff || b[1] !== 0xd8) return undefined
  let i = 2
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return undefined
    const marker = b[i + 1]!
    const length = b.readUInt16BE(i + 2)
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)
    if (isFrame) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) }
    i += 2 + length
  }
  return undefined
}

function webp(b: Buffer): PixelSize | undefined {
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP')
    return undefined
  const chunk = b.toString('ascii', 12, 16)
  if (chunk === 'VP8X') return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 }
  if (chunk === 'VP8L') {
    const bits = b.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  if (chunk === 'VP8 ')
    return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff }
  return undefined
}

function svg(text: string): PixelSize | undefined {
  const tag = /<svg\b[^>]*>/i.exec(text)?.[0]
  if (!tag) return undefined
  const attr = (n: string): number | undefined => {
    const v = new RegExp(`\\s${n}\\s*=\\s*["']\\s*([\\d.]+)(?:px)?\\s*["']`, 'i').exec(tag)?.[1]
    return v ? Number(v) : undefined
  }
  const box = /viewBox\s*=\s*["']([^"']+)["']/i
    .exec(tag)?.[1]
    ?.trim()
    .split(/[\s,]+/)
    .map(Number)
  const width = attr('width') ?? box?.[2]
  const height = attr('height') ?? box?.[3]
  return width && height ? { width: Math.round(width), height: Math.round(height) } : undefined
}

/** Pixel size of a PNG, JPEG, GIF, WebP or SVG file from its header; undefined for anything else. */
export async function imageSize(file: string): Promise<PixelSize | undefined> {
  const b = await readFile(file)
  if (/\.svg$/i.test(file)) return svg(b.toString('utf8'))
  return png(b) ?? gif(b) ?? jpeg(b) ?? webp(b)
}
