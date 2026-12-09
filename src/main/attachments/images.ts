import type { ImageMime } from '@shared/attachments'

/**
 * What main needs from an image codec (ADR 0003): a small preview and a scaled copy for the model.
 * The real one is Electron's `nativeImage` (images-electron.ts); tests use a fake.
 */
export type ImageTools = {
  /** A JPEG no larger than `edge` px on its long edge, or undefined when the image cannot be decoded. */
  thumbnail: (data: Buffer, edge: number) => Buffer | undefined
  /**
   * A copy of the image at most `maxBytes` and `maxSide` px on its long edge, for the model only.
   * Undefined when it cannot be made (an undecodable type, or still too large).
   */
  fit: (
    data: Buffer,
    mime: ImageMime,
    limits: { maxBytes: number; maxSide: number },
  ) => { mime: ImageMime; data: Buffer } | undefined
}
