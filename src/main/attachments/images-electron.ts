import { nativeImage } from 'electron'
import type { NativeImage } from 'electron'
import type { ImageTools } from './images'

const scaled = (img: NativeImage, edge: number): NativeImage => {
  const { width, height } = img.getSize()
  const longest = Math.max(width, height)
  if (longest <= edge) return img
  const k = edge / longest
  return img.resize({
    width: Math.max(1, Math.round(width * k)),
    height: Math.max(1, Math.round(height * k)),
    quality: 'best',
  })
}

/** Electron's own decoder: png and jpeg everywhere; webp and gif only where the platform decodes them. */
export const electronImages: ImageTools = {
  thumbnail: (data, edge) => {
    const img = nativeImage.createFromBuffer(data)
    return img.isEmpty() ? undefined : scaled(img, edge).toJPEG(80)
  },
  fit: (data, mime, { maxBytes, maxSide }) => {
    const img = nativeImage.createFromBuffer(data)
    if (img.isEmpty()) return undefined
    const small = scaled(img, maxSide)
    // Keep png as png when it fits (sharp edges, transparency); photos and the rest go to JPEG.
    if (mime === 'image/png') {
      const out = small.toPNG()
      if (out.length <= maxBytes) return { mime, data: out }
    }
    for (const quality of [85, 70, 50]) {
      const out = small.toJPEG(quality)
      if (out.length <= maxBytes) return { mime: 'image/jpeg', data: out }
    }
    return undefined
  },
}
