import type { AttachmentRef, AttachmentSource, ImageMime } from '@shared/attachments'
import { todo } from '../pending'

/**
 * What main needs from an image codec (kept from spec 026): a small preview and a scaled copy for the
 * model. The real one is Electron's `nativeImage` (moved from `src/main/attachments/images-electron.ts`).
 */
export type ImageTools = {
  /** A JPEG no larger than `edge` px on its long edge, or undefined when the image cannot be decoded. */
  thumbnail: (data: Buffer, edge: number) => Buffer | undefined
  /** A copy within the limits, for the model only; undefined when it cannot be made. */
  fit: (
    data: Buffer,
    mime: ImageMime,
    limits: { maxBytes: number; maxSide: number },
  ) => { mime: ImageMime; data: Buffer } | undefined
}

export type NewAttachment = {
  name: string
  data: Buffer
  source: AttachmentSource
  /** The element it was copied from (kept in `AttachmentRef.libraryId`). */
  elementId?: string
}

export type AddResult = { ok: true; ref: AttachmentRef } | { ok: false; reason: string }

export type AttachmentStoreDeps = { dataDir: string; images: ImageTools; newId: () => string }

/**
 * A session's attachments as plain files (spec 026 layout, moved into the session folder):
 * `<data>/sessions/<sid>/attachments/<id>.<ext>`, `<id>.thumb.jpg`, `<id>.json`. `AttachmentRef.file` is
 * `attachments/<id>.<ext>`, relative to the session folder. The type is sniffed from the bytes, never the
 * name; a refusal carries a plain reason (too large, not an image, a PDF, too large for the model).
 */
export type AttachmentStore = {
  add: (sessionId: string, input: NewAttachment) => Promise<AddResult>
  get: (sessionId: string, id: string) => Promise<AttachmentRef | undefined>
  list: (sessionId: string) => Promise<AttachmentRef[]>
  /** Removes the files unless `isSent` says the message went out; returns true when removed. */
  discard: (
    sessionId: string,
    id: string,
    isSent: (id: string) => Promise<boolean>,
  ) => Promise<boolean>
  /** Absolute path of the original, for main only. */
  pathOf: (sessionId: string, ref: Pick<AttachmentRef, 'file'>) => string
}

export function createAttachmentStore(deps: AttachmentStoreDeps): AttachmentStore {
  return {
    add: (sessionId, input) => todo('AttachmentStore.add', deps, sessionId, input),
    get: (sessionId, id) => todo('AttachmentStore.get', sessionId, id),
    list: (sessionId) => todo('AttachmentStore.list', sessionId),
    discard: (sessionId, id, isSent) => todo('AttachmentStore.discard', sessionId, id, isSent),
    pathOf: (sessionId, ref) => todo('AttachmentStore.pathOf', sessionId, ref),
  }
}
