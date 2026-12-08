import { describe, expect, it } from 'vitest'
import { sniffFont, sniffLogo } from './sniff'

const png = (w: number, h: number): Buffer => {
  const b = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b)
  b.writeUInt32BE(13, 8)
  b.write('IHDR', 12)
  b.writeUInt32BE(w, 16)
  b.writeUInt32BE(h, 20)
  return b
}
const svg = (body: string, attrs = 'width="120" height="40"'): Buffer =>
  Buffer.from(
    `<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${body}</svg>`,
  )

describe('sniffLogo', () => {
  it('reads a png by its bytes and returns its size', () => {
    expect(sniffLogo(png(300, 90))).toEqual({ ext: 'png', width: 300, height: 90 })
  })
  it('reads a jpeg size from its frame header', () => {
    const jpg = Buffer.from([
      0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x32, 0x00, 0x64, 0x03,
    ])
    expect(sniffLogo(Buffer.concat([jpg, Buffer.alloc(20)]))).toEqual({
      ext: 'jpg',
      width: 100,
      height: 50,
    })
  })
  it('reads a lossy webp size', () => {
    const b = Buffer.alloc(40)
    b.write('RIFF', 0)
    b.write('WEBP', 8)
    b.write('VP8 ', 12)
    b.writeUInt16LE(640, 26)
    b.writeUInt16LE(480, 28)
    expect(sniffLogo(b)).toEqual({ ext: 'webp', width: 640, height: 480 })
  })
  it('accepts a clean svg and uses width and height, else the viewBox', () => {
    expect(sniffLogo(svg('<rect/>'))).toEqual({ ext: 'svg', width: 120, height: 40 })
    expect(sniffLogo(svg('<rect/>', 'viewBox="0 0 200 50"'))).toMatchObject({
      width: 200,
      height: 50,
    })
  })
  it('rejects an svg with a script, an event attribute or a javascript link, with a reason', () => {
    for (const body of [
      '<script>alert(1)</script>',
      '<rect onclick="x()"/>',
      '<a href="javascript:x()"/>',
    ]) {
      const r = sniffLogo(svg(body))
      expect(r).toEqual({ error: expect.stringMatching(/script|safe/i) })
    }
  })
  it('decides by content, not by name: text posing as an image is rejected', () => {
    expect(sniffLogo(Buffer.from('hello world'))).toEqual({
      error: expect.stringMatching(/png, jpg, webp or svg/i),
    })
  })
})

describe('sniffFont', () => {
  it('recognises woff2, otf and ttf by their first bytes', () => {
    expect(sniffFont(Buffer.from('wOF2....'))).toEqual({ ext: 'woff2' })
    expect(sniffFont(Buffer.from('OTTO....'))).toEqual({ ext: 'otf' })
    expect(sniffFont(Buffer.from([0, 1, 0, 0, 0, 0]))).toEqual({ ext: 'ttf' })
  })
  it('rejects anything else, such as an image', () => {
    expect(sniffFont(png(1, 1))).toEqual({ error: expect.stringMatching(/ttf, otf or woff2/i) })
  })
})
