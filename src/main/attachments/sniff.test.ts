import { describe, expect, it } from 'vitest'
import { gif, jpeg, png, webp } from './fixtures'
import { sniffImage } from './sniff'

describe('sniffImage', () => {
  it('reads png, jpeg and gif type and size', () => {
    expect(sniffImage(png(30, 20))).toEqual({ mime: 'image/png', width: 30, height: 20 })
    expect(sniffImage(jpeg(640, 480))).toEqual({ mime: 'image/jpeg', width: 640, height: 480 })
    expect(sniffImage(gif(12, 9))).toEqual({ mime: 'image/gif', width: 12, height: 9 })
  })
  it('reads the three webp layouts', () => {
    for (const kind of ['VP8 ', 'VP8X', 'VP8L'] as const)
      expect(sniffImage(webp(321, 123, kind))).toEqual({
        mime: 'image/webp',
        width: 321,
        height: 123,
      })
  })
  it('refuses other types and broken files whatever they claim', () => {
    expect(sniffImage(Buffer.from('%PDF-1.7 hello'))).toBeUndefined()
    expect(sniffImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBeUndefined()
    expect(sniffImage(Buffer.alloc(0))).toBeUndefined()
    expect(sniffImage(png(10, 10).subarray(0, 20))).toBeUndefined()
    expect(sniffImage(png(0, 10))).toBeUndefined()
  })
})
