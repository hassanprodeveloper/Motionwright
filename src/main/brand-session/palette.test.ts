import { readFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { rgbOf } from './contrast'
import { paletteOf } from './palette'

const fixture = (name: string): Uint8Array =>
  new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)))

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc = (b: Buffer): number => {
  let c = 0xffffffff
  for (const x of b) c = (crcTable[(c ^ x) & 255] ?? 0) ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type: string, data: Buffer): Buffer => {
  const body = Buffer.concat([Buffer.from(type), data])
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const sum = Buffer.alloc(4)
  sum.writeUInt32BE(crc(body))
  return Buffer.concat([len, body, sum])
}
/** An RGBA PNG: a transparent canvas with a solid square in the middle. */
function squarePng(size: number, rgba: [number, number, number, number]): Uint8Array {
  const head = Buffer.alloc(13)
  head.writeUInt32BE(size, 0)
  head.writeUInt32BE(size, 4)
  head.set([8, 6, 0, 0, 0], 8)
  const rows: number[] = []
  for (let y = 0; y < size; y++) {
    rows.push(0)
    for (let x = 0; x < size; x++) {
      const inside = x > size / 4 && x < (size * 3) / 4 && y > size / 4 && y < (size * 3) / 4
      rows.push(...(inside ? rgba : [0, 0, 0, 0]))
    }
  }
  return new Uint8Array(
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', head),
      chunk('IDAT', deflateSync(Buffer.from(rows))),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  )
}

const near = (a: string | undefined, b: string, d = 12): boolean =>
  a !== undefined && rgbOf(a).every((c, i) => Math.abs(c - (rgbOf(b)[i] ?? 0)) <= d)

describe('paletteOf (node-vibrant on PNG bytes)', () => {
  it('reads the ember colour of the real app icon (recorded in Electron 45.6.1 as #f2532c)', async () => {
    const out = await paletteOf(fixture('logo.png'))
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(out.swatches.length).toBeGreaterThan(1)
    expect(out.swatches.length).toBeLessThanOrEqual(6)
    expect(near(out.swatches[0]?.hex, '#f2532c')).toBe(true)
    expect(out.width).toBe(512)
  })
  it('reads a PNG made from a real JPEG', async () => {
    const out = await paletteOf(fixture('logo-from-jpg.png'))
    expect(out.ok && out.swatches.some((s) => near(s.hex, '#ec5a37', 40))).toBe(true)
  })
  it('ignores a transparent background', async () => {
    const out = await paletteOf(squarePng(64, [0, 128, 255, 255]))
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(near(out.swatches[0]?.hex, '#0080ff', 40)).toBe(true)
    expect(out.swatches.some((s) => s.hex === '#000000')).toBe(false)
  })
  it('refuses bytes that are not a PNG, and an oversize raster', async () => {
    expect((await paletteOf(new Uint8Array([1, 2, 3]))).ok).toBe(false)
    const big = new Uint8Array(600 * 1024)
    big.set([0x89, 0x50, 0x4e, 0x47])
    expect((await paletteOf(big)).ok).toBe(false)
  })
})
