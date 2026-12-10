import { readFile, stat } from 'node:fs/promises'
import { basename } from 'node:path'
import { ATTACH_LIMITS } from '@shared/attachments'
import type { AttachBatch, AttachmentRef, AttachmentSource } from '@shared/attachments'
import type { ElementView } from '@shared/assets/library'
import type { ModelImage } from '../../engine/port'
import type { ElementStore } from '../../elements/store'
import { mb } from './check'
import { loadModelImages } from './model-input'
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

type Item = { name: string; read: () => Promise<Buffer>; size?: () => Promise<number> }

export function createAttachmentService(deps: AttachmentServiceDeps): AttachmentService {
  const { store } = deps
  const intake = async (
    sid: string,
    items: Item[],
    source: AttachmentSource,
    elementIds: (string | undefined)[] = [],
  ): Promise<AttachBatch> => {
    const batch: AttachBatch = { added: [], rejected: [] }
    for (const [i, item] of items.entries()) {
      const size = await item.size?.().catch(() => undefined)
      if (size !== undefined && size > ATTACH_LIMITS.maxBytes) {
        const reason = `${item.name} is larger than ${mb(ATTACH_LIMITS.maxBytes)}.`
        batch.rejected.push({ name: item.name, reason })
        continue
      }
      const data = await item.read().catch(() => undefined)
      if (!data) {
        batch.rejected.push({ name: item.name, reason: `${item.name} could not be read.` })
        continue
      }
      const elementId = elementIds[i]
      const r = await store.add(sid, {
        name: item.name,
        data,
        source,
        ...(elementId ? { elementId } : {}),
      })
      if (r.ok) batch.added.push(r.ref)
      else batch.rejected.push({ name: item.name, reason: r.reason })
    }
    return batch
  }
  const fileItem = (file: string, name = basename(file)): Item => ({
    name,
    read: () => readFile(file),
    size: async () => (await stat(file)).size,
  })

  return {
    add: (sid, name, data, source) =>
      intake(sid, [{ name, read: async () => Buffer.from(data) }], source),
    pick: async (sid) =>
      intake(
        sid,
        (await deps.pickFiles()).map((f) => fileItem(f)),
        'upload',
      ),
    fromElements: async (sid, ids) => {
      const items: Item[] = []
      const kept: string[] = []
      const rejected: AttachBatch['rejected'] = []
      for (const id of ids) {
        const e = await deps.elements.get(id)
        if (!e) rejected.push({ name: id, reason: 'That element is no longer in the library.' })
        else if (e.kind !== 'image' && e.kind !== 'logo')
          rejected.push({
            name: e.name,
            reason: `Only images and logos can be attached; "${e.name}" is a ${e.kind}.`,
          })
        else {
          items.push(fileItem(deps.elements.absolutePath(e), e.name))
          kept.push(e.id)
        }
      }
      const batch = await intake(sid, items, 'library', kept)
      return { added: batch.added, rejected: [...batch.rejected, ...rejected] }
    },
    discard: (sid, id) => store.discard(sid, id, (a) => deps.isSent(sid, a)),
    resolve: async (sid, ids) => {
      if (new Set(ids).size !== ids.length) throw new Error('The same image is attached twice.')
      if (ids.length > ATTACH_LIMITS.maxCount)
        throw new Error(`Attach at most ${String(ATTACH_LIMITS.maxCount)} images per message.`)
      const refs: AttachmentRef[] = []
      for (const a of ids) {
        const ref = await store.get(sid, a)
        if (!ref)
          throw new Error('An attached image is no longer available. Remove it and add it again.')
        refs.push(ref)
      }
      if (refs.reduce((n, r) => n + r.bytes, 0) > ATTACH_LIMITS.maxTotalBytes)
        throw new Error(
          `The images are larger than ${mb(ATTACH_LIMITS.maxTotalBytes)} together. Remove some.`,
        )
      return refs
    },
    modelImages: (sid, refs) => loadModelImages(deps.images, (r) => store.pathOf(sid, r), refs),
    promote: async (sid, id, name) => {
      const ref = await store.get(sid, id)
      if (!ref) throw new Error('This image is no longer in the chat.')
      const e = await deps.elements.add({
        kind: 'image',
        name: name ?? ref.name.slice(0, 60),
        from: store.pathOf(sid, ref),
        source: 'upload',
      })
      return deps.viewOf(e.id)
    },
  }
}
