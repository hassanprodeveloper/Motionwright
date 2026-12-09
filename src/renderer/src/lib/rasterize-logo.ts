import { MAX_RASTER_BYTES } from '@shared/brand-session'
import { fitSize } from './brand-session-view'

const loadImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image()
    // The media protocol answers with a CORS header so the canvas stays readable.
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('The logo could not be opened.'))
    img.src = url
  })

/**
 * Draws any allowed logo (png, jpg, webp or svg) through an img tag, so no script in an svg ever runs, onto a
 * canvas of at most 512 px on the long side and returns PNG bytes. Needed because node-vibrant in main reads
 * only PNG (spec 012). Transparent pixels stay transparent; main ignores them.
 */
export async function rasterizeLogo(url: string): Promise<Uint8Array<ArrayBuffer>> {
  const img = await loadImage(url)
  const { width, height } = fitSize(img.naturalWidth || 512, img.naturalHeight || 512)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('The logo could not be drawn.')
  ctx.drawImage(img, 0, 0, width, height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('The logo could not be read.')
  const bytes = new Uint8Array(await blob.arrayBuffer())
  if (bytes.length > MAX_RASTER_BYTES) throw new Error('The logo image is too large.')
  return bytes
}
