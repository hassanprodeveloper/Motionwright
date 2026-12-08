import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { app, BrowserWindow, dialog } from 'electron'
import type { ChatService } from '../chat/types'
import type { GenerationStore } from '../generations/store'
import { createStateStore } from '../modules/state'
import type { VersionStore } from '../versions/store'
import type { SaveDialog } from './export'
import { createGalleryService } from './service'
import type { GalleryService } from './service'
import { createFfmpegThumbnailer } from './thumbnail'

const run = (file: string, args: string[]): Promise<void> =>
  new Promise((resolve, reject) =>
    execFile(file, args, { timeout: 30_000 }, (error) => (error ? reject(error) : resolve())),
  )

/** The save dialog is opened here, in main, over the focused window. */
const saveDialog: SaveDialog = async ({ defaultName }) => {
  const options = { defaultPath: defaultName, filters: [{ name: 'Video', extensions: ['mp4'] }] }
  const win = BrowserWindow.getFocusedWindow()
  const result = win
    ? await dialog.showSaveDialog(win, options)
    : await dialog.showSaveDialog(options)
  return result.canceled ? undefined : result.filePath
}

/** Real-process wiring: the ffmpeg the setup page installed, the OS save dialog, the chat's busy state. */
export function createRealGallery(deps: {
  generations: GenerationStore
  versions: VersionStore
  chat: ChatService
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
    isBusy: deps.chat.isBusy,
    dependentsOf: async () => [], // brand kits and collections arrive in later slices
  })
}
