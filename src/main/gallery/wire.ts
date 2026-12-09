import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { app, BrowserWindow, dialog } from 'electron'
import type { ChatService } from '../chat/types'
import type { GenerationStore } from '../generations/store'
import { createStateStore } from '../modules/state'
import type { VersionStore } from '../versions/store'
import type { FolderDialog, SaveDialog } from './export'
import { createGalleryService } from './service'
import type { GalleryService } from './service'
import { createFfmpegThumbnailer } from './thumbnail'

const run = (file: string, args: string[]): Promise<void> =>
  new Promise((resolve, reject) =>
    execFile(file, args, { timeout: 30_000 }, (error) => (error ? reject(error) : resolve())),
  )

/** The save dialog is opened here, in main, over the focused window. */
const FILTERS = {
  mp4: { name: 'Video', extensions: ['mp4'] },
  png: { name: 'Image', extensions: ['png'] },
  pdf: { name: 'PDF', extensions: ['pdf'] },
}
const saveDialog: SaveDialog = async ({ defaultName, extension = 'mp4' }) => {
  const options = { defaultPath: defaultName, filters: [FILTERS[extension]] }
  const win = BrowserWindow.getFocusedWindow()
  const result = win
    ? await dialog.showSaveDialog(win, options)
    : await dialog.showSaveDialog(options)
  return result.canceled ? undefined : result.filePath
}

/** A folder picker, also opened here in main. */
const folderDialog: FolderDialog = async () => {
  const options = { properties: ['openDirectory' as const, 'createDirectory' as const] }
  const win = BrowserWindow.getFocusedWindow()
  const result = win
    ? await dialog.showOpenDialog(win, options)
    : await dialog.showOpenDialog(options)
  return result.canceled ? undefined : result.filePaths[0]
}

/** Real-process wiring: the ffmpeg the setup page installed, the OS save dialog, the chat's busy state. */
export function createRealGallery(deps: {
  generations: GenerationStore
  versions: VersionStore
  chat: ChatService
  collectionNameOf?: (collectionId: string) => Promise<string | undefined>
}): GalleryService {
  const state = createStateStore(join(app.getPath('userData'), 'tools'))
  const thumbnailer = createFfmpegThumbnailer({
    run,
    ffmpegPath: async () => {
      const entry = (await state.load()).installed.ffmpeg
      return entry && existsSync(entry.binPath) ? entry.binPath : undefined
    },
  })
  return createGalleryService({
    generations: deps.generations,
    versions: deps.versions,
    thumbnailer,
    dialog: saveDialog,
    folder: folderDialog,
    isBusy: deps.chat.isBusy,
    dependentsOf: async () => [], // brand kits and collections arrive in later slices
    collectionNameOf: deps.collectionNameOf,
  })
}
