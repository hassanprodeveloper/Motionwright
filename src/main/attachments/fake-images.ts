import type { ImageTools } from './images'

/** Test codec: a fixed thumbnail, and a "scaled" copy that is always small. Switch `canDecode` off to simulate an undecodable type. */
export function fakeImages(canDecode = true): ImageTools {
  return {
    thumbnail: () => (canDecode ? Buffer.from('thumb-bytes') : undefined),
    fit: (_data, _mime, { maxBytes }) =>
      canDecode && maxBytes > 100
        ? { mime: 'image/jpeg', data: Buffer.from('fit-bytes') }
        : undefined,
  }
}
