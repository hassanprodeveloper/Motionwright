import { readFile, stat } from 'node:fs/promises'
import { basename } from 'node:path'
import { ATTACH_LIMITS } from '@shared/attachments'
import type { MediaBatch, MediaEntry } from '@shared/media-library'
import type { MediaStore } from './media-store'

type Deps = {
  store: MediaStore
  /** The native open dialog (images, several allowed); empty when cancelled. */
  pickFiles: () => Promise<string[]>
  /** Ids of Reference media that chats copied from, one per use, to warn before delete. */
  libraryIdsInUse: () => Promise<string[]>
}

export type MediaService = ReturnType<typeof createMediaService>

/** What the renderer can do with the Reference media library; refusals come back in `rejected`. */
export function createMediaService({ store, pickFiles, libraryIdsInUse }: Deps) {
  const intake = async (
    items: { name: string; size?: () => Promise<number>; read: () => Promise<Buffer> }[],
  ): Promise<MediaBatch> => {
    const batch: MediaBatch = { added: [], rejected: [] }
    for (const item of items) {
      const size = await item.size?.().catch(() => undefined)
      if (size !== undefined && size > ATTACH_LIMITS.maxBytes) {
        batch.rejected.push({ name: item.name, reason: `${item.name} is larger than 10 MB.` })
        continue
      }
      const data = await item.read().catch(() => undefined)
      if (!data) {
        batch.rejected.push({ name: item.name, reason: `${item.name} could not be read.` })
        continue
      }
      const r = await store.add(item.name, data)
      if (r.ok) batch.added.push(r.entry)
      else batch.rejected.push({ name: r.name, reason: r.reason })
    }
    return batch
  }
  return {
    list: (): Promise<MediaEntry[]> => store.list(),
    add: (name: string, data: Uint8Array): Promise<MediaBatch> =>
      intake([{ name, read: async () => Buffer.from(data) }]),
    import: async (): Promise<MediaBatch> =>
      intake(
        (await pickFiles()).map((file) => ({
          name: basename(file),
          size: async () => (await stat(file)).size,
          read: () => readFile(file),
        })),
      ),
    rename: (id: string, name: string): Promise<MediaEntry> => store.rename(id, name),
    usage: async (id: string): Promise<{ count: number }> => ({
      count: (await libraryIdsInUse()).filter((x) => x === id).length,
    }),
    remove: (id: string): Promise<void> => store.remove(id),
  }
}
