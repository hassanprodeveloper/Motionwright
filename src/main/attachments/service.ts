import { readFile, stat } from 'node:fs/promises'
import { basename } from 'node:path'
import { ATTACH_LIMITS } from '@shared/attachments'
import type { AttachBatch, AttachmentRef, AttachmentSource } from '@shared/attachments'
import type { ModelImage } from '../agent/port'
import type { ImageTools } from './images'
import { loadModelImages } from './model-input'
import type { AttachmentStore } from './store'

/** Reads a Reference media image so it can be copied into a chat. */
export type MediaSource = {
  read: (mediaId: string) => Promise<{ name: string; data: Buffer } | undefined>
}

type Deps = {
  store: AttachmentStore
  images: ImageTools
  /** True when the attachment is already part of a sent message. */
  isSent: (generationId: string, attachmentId: string) => Promise<boolean>
  /** The native open dialog (images, several allowed), shown by main. Empty when cancelled. */
  pickFiles: () => Promise<string[]>
  media?: MediaSource
}

export type AttachmentService = ReturnType<typeof createAttachmentService>

/** Staging, sending and cleaning of a generation's attachments (spec 026). Refusals never throw: they come back with a reason. */
export function createAttachmentService({ store, images, isSent, pickFiles, media }: Deps) {
  const intake = async (
    id: string,
    items: {
      name: string
      read: () => Promise<Buffer | undefined>
      size?: () => Promise<number>
    }[],
    source: AttachmentSource,
    libraryIds: (string | undefined)[] = [],
  ): Promise<AttachBatch> => {
    const batch: AttachBatch = { added: [], rejected: [] }
    for (const [i, item] of items.entries()) {
      const size = await item.size?.().catch(() => undefined)
      if (size !== undefined && size > ATTACH_LIMITS.maxBytes) {
        batch.rejected.push({
          name: item.name,
          reason: `${item.name} is larger than ${String(ATTACH_LIMITS.maxBytes / 1024 / 1024)} MB.`,
        })
        continue
      }
      const data = await item.read().catch(() => undefined)
      if (!data) {
        batch.rejected.push({ name: item.name, reason: `${item.name} could not be read.` })
        continue
      }
      const r = await store.add(id, { name: item.name, data, source, libraryId: libraryIds[i] })
      if (r.ok) batch.added.push(r.ref)
      else batch.rejected.push({ name: item.name, reason: r.reason })
    }
    return batch
  }

  return {
    add: (id: string, name: string, data: Uint8Array, source: 'paste' | 'drop' | 'upload') =>
      intake(id, [{ name, read: async () => Buffer.from(data) }], source),
    pick: async (id: string): Promise<AttachBatch> => {
      const files = await pickFiles()
      return intake(
        id,
        files.map((file) => ({
          name: basename(file),
          read: () => readFile(file),
          size: async () => (await stat(file)).size,
        })),
        'upload',
      )
    },
    fromLibrary: async (id: string, mediaIds: string[]): Promise<AttachBatch> => {
      const found = await Promise.all(mediaIds.map(async (m) => ({ m, got: await media?.read(m) })))
      const batch = await intake(
        id,
        found.flatMap(({ got }) => (got ? [{ name: got.name, read: async () => got.data }] : [])),
        'library',
        found.flatMap(({ m, got }) => (got ? [m] : [])),
      )
      for (const { m, got } of found)
        if (!got)
          batch.rejected.push({ name: m, reason: 'That image is no longer in the library.' })
      return batch
    },
    discard: (id: string, attachmentId: string): Promise<boolean> =>
      store.discard(id, attachmentId, (a) => isSent(id, a)),
    /** The refs of staged ids, in order; throws a plain reason when something cannot be sent. */
    resolve: async (id: string, ids: readonly string[]): Promise<AttachmentRef[]> => {
      if (new Set(ids).size !== ids.length) throw new Error('The same image is attached twice.')
      if (ids.length > ATTACH_LIMITS.maxCount)
        throw new Error(`Attach at most ${String(ATTACH_LIMITS.maxCount)} images per message.`)
      const refs: AttachmentRef[] = []
      for (const a of ids) {
        const ref = await store.get(id, a)
        if (!ref)
          throw new Error('An attached image is no longer available. Remove it and add it again.')
        refs.push(ref)
      }
      if (refs.reduce((n, r) => n + r.bytes, 0) > ATTACH_LIMITS.maxTotalBytes)
        throw new Error(
          `The images are larger than ${String(ATTACH_LIMITS.maxTotalBytes / 1024 / 1024)} MB together. Remove some.`,
        )
      return refs
    },
    modelImages: (id: string, refs: readonly AttachmentRef[]): Promise<ModelImage[]> =>
      loadModelImages(images, (r) => store.pathOf(id, r), refs),
    list: store.list,
    get: store.get,
    pathOf: store.pathOf,
  }
}
