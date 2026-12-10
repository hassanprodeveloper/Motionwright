import type { ImageMime } from '@shared/attachments'

export type Sniffed = { mime: ImageMime; width: number; height: number }

const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

function jpegSize(b: Buffer): { width: number; height: number } | undefined {
  let i = 2
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return undefined
    const marker = b[i + 1] ?? 0
    if (marker === 0xff) {
      i += 1
      continue
    }
    // Start-of-frame markers carry the size; C4, C8 and CC are not frames.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) }
    i += 2 + b.readUInt16BE(i + 2)
  }
  return undefined
}

function webpSize(b: Buffer): { width: number; height: number } | undefined {
  const kind = b.toString('latin1', 12, 16)
  if (kind === 'VP8 ' && b.length >= 30 && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a)
    return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff }
  if (kind === 'VP8X' && b.length >= 30)
    return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 }
  if (kind === 'VP8L' && b.length >= 25 && b[20] === 0x2f) {
    const bits = b.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 }
  }
  return undefined
}

/**
 * Type and size of an image from its first bytes. The name and the claimed mime are never trusted
 * (spec 026); anything that is not a png, jpeg, gif or webp with a positive size is undefined.
 */
export function sniffImage(b: Buffer): Sniffed | undefined {
  let found: { mime: ImageMime; width: number; height: number } | undefined
  if (b.length >= 24 && b.subarray(0, 8).equals(PNG) && b.toString('latin1', 12, 16) === 'IHDR')
    found = { mime: 'image/png', width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
  else if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    const size = jpegSize(b)
    if (size) found = { mime: 'image/jpeg', ...size }
  } else if (b.length >= 10 && /^GIF8[79]a$/.test(b.toString('latin1', 0, 6)))
    found = { mime: 'image/gif', width: b.readUInt16LE(6), height: b.readUInt16LE(8) }
  else if (
    b.length >= 16 &&
    b.toString('latin1', 0, 4) === 'RIFF' &&
    b.toString('latin1', 8, 12) === 'WEBP'
  ) {
    const size = webpSize(b)
    if (size) found = { mime: 'image/webp', ...size }
  }
  return found && found.width > 0 && found.height > 0 ? found : undefined
}
