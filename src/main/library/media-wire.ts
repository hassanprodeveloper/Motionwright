import { join } from 'node:path'
import { app } from 'electron'
import { electronImages } from '../attachments/images-electron'
import { pickImageFiles } from '../attachments/wire'
import type { GenerationStore } from '../generations/store'
import { createMediaService } from './media-service'
import type { MediaService } from './media-service'
import { createMediaStore } from './media-store'
import type { MediaStore } from './media-store'

/** The Reference media library as folders under `<userData>/data/libraries/media`; deleted images go to the shared trash. */
export function createRealMediaStore(): MediaStore {
  const data = join(app.getPath('userData'), 'data')
  return createMediaStore({
    root: join(data, 'libraries'),
    trashRoot: join(data, 'trash'),
    images: electronImages,
  })
}

/** Real-process wiring: the native dialog, and a scan of every chat for the images copied from the library. */
export function createRealMedia(deps: {
  store: MediaStore
  generations: Pick<GenerationStore, 'list' | 'readChat'>
}): MediaService {
  return createMediaService({
    store: deps.store,
    pickFiles: pickImageFiles,
    libraryIdsInUse: async () => {
      const chats = await Promise.all(
        (await deps.generations.list()).map((g) => deps.generations.readChat(g.id).catch(() => [])),
      )
      return chats.flatMap((blocks) =>
        blocks.flatMap((b) =>
          b.type === 'text'
            ? (b.attachments ?? []).flatMap((a) => (a.libraryId ? [a.libraryId] : []))
            : [],
        ),
      )
    },
  })
}
