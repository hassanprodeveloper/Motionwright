import { statfs } from 'node:fs/promises'
import { app, BrowserWindow, dialog } from 'electron'
import { sendEvent } from '../claude/wire'
import type { ChatService } from '../chat/types'
import type { GenerationStore } from '../generations/store'
import type { MediaStore } from '../library/media-store'
import type { LibraryStore } from '../library/store'
import type { VersionStore } from '../versions/store'
import { createStorageService } from './service'
import type { StorageService } from './service'

/** The save dialog is opened here, in main, over the focused window. */
async function zipDialog(): Promise<string | undefined> {
  const options = {
    defaultPath: `Motionwright export ${new Date().toISOString().slice(0, 10)}.zip`,
    filters: [{ name: 'Zip archive', extensions: ['zip'] }],
  }
  const win = BrowserWindow.getFocusedWindow()
  const result = win
    ? await dialog.showSaveDialog(win, options)
    : await dialog.showSaveDialog(options)
  return result.canceled ? undefined : result.filePath
}

/** Real-process wiring of the storage service over the user-data folder. */
export function createRealStorage(deps: {
  generations: GenerationStore
  versions: VersionStore
  chat: ChatService
  library: LibraryStore
  media: MediaStore
}): StorageService {
  const root = app.getPath('userData')
  return createStorageService({
    root,
    now: () => new Date(),
    freeBytes: async () => {
      const s = await statfs(root)
      return s.bavail * s.bsize
    },
    generations: async () =>
      (await deps.generations.list()).map((g) => ({ id: g.id, title: g.title })),
    versions: deps.versions,
    isBusy: deps.chat.isBusy,
    markRemoved: async (id, versionIds, removed) => {
      // Best effort: a generation that never had a chat has nothing to mark, and the files are already gone.
      const blocks = await deps.generations.readChat(id).catch(() => [])
      for (const b of blocks)
        if (b.type === 'result' && versionIds.includes(b.versionId))
          await deps.generations.appendChat(id, { op: 'patch', id: b.id, patch: { removed } })
    },
    restoreGeneration: async (folder) => void (await deps.generations.restoreFromTrash(folder)),
    restoreLibrary: async (library, folder) =>
      void (await (library === 'media'
        ? deps.media.restore(folder)
        : deps.library.restore(library, folder))),
    dialog: zipDialog,
    appVersion: app.getVersion(),
    emit: (progress) => sendEvent('storage:exportProgress', progress),
  })
}
