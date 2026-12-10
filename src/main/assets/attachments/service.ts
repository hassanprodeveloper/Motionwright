import type { AttachBatch, AttachmentRef } from '@shared/attachments'
import type { ElementView } from '@shared/assets/library'
import type { ModelImage } from '../../engine/port'
import type { ElementStore } from '../../elements/store'
import { todo } from '../pending'
import type { AttachmentStore, ImageTools } from './store'

export type AttachmentServiceDeps = {
  store: AttachmentStore
  images: ImageTools
  elements: Pick<ElementStore, 'get' | 'add' | 'absolutePath'>
  /** True when the attachment is part of a sent message (W4 reads chat.ndjson). */
  isSent: (sessionId: string, attachmentId: string) => Promise<boolean>
  /** Native open dialog (images, several); empty when cancelled. */
  pickFiles: () => Promise<string[]>
  /** Element view (url, bytes) for a promoted attachment; shared with the element service. */
  viewOf: (elementId: string) => Promise<ElementView>
}

/** Staging, sending and promoting a session's images (spec 026 behaviour, on sessions and elements). */
export type AttachmentService = {
  add: (
    sessionId: string,
    name: string,
    data: Uint8Array,
    source: 'paste' | 'drop' | 'upload',
  ) => Promise<AttachBatch>
  pick: (sessionId: string) => Promise<AttachBatch>
  /** Copies image and logo elements in; other kinds and missing ids are rejected with a reason. */
  fromElements: (sessionId: string, elementIds: string[]) => Promise<AttachBatch>
  discard: (sessionId: string, attachmentId: string) => Promise<boolean>
  /**
   * The refs of staged ids in order, for `UserMessage.attachments`. Throws a plain reason for a repeat,
   * more than ATTACH_LIMITS.maxCount, more than maxTotalBytes together, or an id that is gone.
   */
  resolve: (sessionId: string, ids: readonly string[]) => Promise<AttachmentRef[]>
  /** Scaled base64 copies for the engine (W1 `EngineTurnInput.images`). */
  modelImages: (sessionId: string, refs: readonly AttachmentRef[]) => Promise<ModelImage[]>
  /** Saves an attachment to the library as an `image` element (name: given, else the attachment name). */
  promote: (sessionId: string, attachmentId: string, name?: string) => Promise<ElementView>
}

export function createAttachmentService(deps: AttachmentServiceDeps): AttachmentService {
  return {
    add: (sessionId, name, data, source) =>
      todo('AttachmentService.add', deps, sessionId, name, data, source),
    pick: (sessionId) => todo('AttachmentService.pick', sessionId),
    fromElements: (sessionId, ids) => todo('AttachmentService.fromElements', sessionId, ids),
    discard: (sessionId, id) => todo('AttachmentService.discard', sessionId, id),
    resolve: (sessionId, ids) => todo('AttachmentService.resolve', sessionId, ids),
    modelImages: (sessionId, refs) => todo('AttachmentService.modelImages', sessionId, refs),
    promote: (sessionId, id, name) => todo('AttachmentService.promote', sessionId, id, name),
  }
}
