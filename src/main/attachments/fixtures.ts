import { deflateSync } from 'node:zlib'

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc = (b: Buffer): number => {
  let c = ~0
  for (const x of b) c = (crcTable[(c ^ x) & 255] ?? 0) ^ (c >>> 8)
  return ~c >>> 0
}
const chunk = (type: string, data: Buffer): Buffer => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const sum = Buffer.alloc(4)
  sum.writeUInt32BE(crc(body))
  return Buffer.concat([len, body, sum])
}

/** A real, decodable png of one flat colour (test fixture). */
export function png(width: number, height: number, rgb: [number, number, number] = [200, 30, 30]) {
  const row = Buffer.alloc(width * 3 + 1)
  for (let x = 0; x < width; x++) rgb.forEach((v, i) => (row[1 + x * 3 + i] = v))
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width, 0)
  head.writeUInt32BE(height, 4)
  head[8] = 8
  head[9] = 2
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(Buffer.concat(Array.from({ length: height }, () => row)))),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/** Header-only gif (enough for type and size sniffing). */
export function gif(width: number, height: number): Buffer {
  const b = Buffer.alloc(13)
  b.write('GIF89a')
  b.writeUInt16LE(width, 6)
  b.writeUInt16LE(height, 8)
  return b
}

/** Smallest jpeg-shaped file: SOI, an APP0 segment, then a baseline start-of-frame. */
export function jpeg(width: number, height: number): Buffer {
  const app0 = Buffer.from([0xff, 0xe0, 0, 4, 0, 0])
  const sof = Buffer.alloc(19)
  sof.set([0xff, 0xc0, 0, 17, 8])
  sof.writeUInt16BE(height, 5)
  sof.writeUInt16BE(width, 7)
  sof[9] = 3
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof, Buffer.from([0xff, 0xd9])])
}

/** Header-only lossy webp (VP8) or extended webp (VP8X). */
export function webp(
  width: number,
  height: number,
  kind: 'VP8 ' | 'VP8X' | 'VP8L' = 'VP8 ',
): Buffer {
  const b = Buffer.alloc(40)
  b.write('RIFF', 0)
  b.writeUInt32LE(32, 4)
  b.write('WEBP', 8)
  b.write(kind, 12)
  if (kind === 'VP8 ') {
    b.set([0x9d, 0x01, 0x2a], 23)
    b.writeUInt16LE(width, 26)
    b.writeUInt16LE(height, 28)
  } else if (kind === 'VP8X') {
    b.writeUIntLE(width - 1, 24, 3)
    b.writeUIntLE(height - 1, 27, 3)
  } else {
    const bits = (width - 1) | ((height - 1) << 14)
    b[20] = 0x2f
    b.writeUInt32LE(bits >>> 0, 21)
  }
  return b
}
