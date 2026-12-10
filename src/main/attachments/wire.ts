import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { BrowserWindow, dialog } from 'electron'
import { brandSessionsRoot } from '../brand-session/paths'
import type { GenerationStore } from '../generations/store'
import { electronImages } from './images-electron'
import { createAttachmentService } from './service'
import type { AttachmentService, MediaSource } from './service'
import { createAttachmentStore } from './store'

/** The native open dialog is shown here in main, over the focused window (the renderer never touches files). */
export const pickImageFiles = async (): Promise<string[]> => {
  const options = {
    properties: ['openFile' as const, 'multiSelections' as const],
    filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }],
  }
  const win = BrowserWindow.getFocusedWindow()
  const result = win
    ? await dialog.showOpenDialog(win, options)
    : await dialog.showOpenDialog(options)
  return result.canceled ? [] : result.filePaths
}

/** Real-process wiring: files under each generation folder, Electron's image codec, the native dialog. */
export function createRealAttachments(deps: {
  generations: Pick<GenerationStore, 'folder' | 'readChat'>
  media?: MediaSource
}): AttachmentService {
  const images = electronImages
  return createAttachmentService({
    store: createAttachmentStore({
      // A brand kit session keeps its images in its own folder (spec 048).
      folderOf: (id) => {
        const brand = join(brandSessionsRoot(), id)
        return existsSync(brand) ? brand : deps.generations.folder(id)
      },
      images,
    }),
    images,
    isSent: async (id, attachmentId) =>
      (await deps.generations.readChat(id)).some(
        (b) => b.type === 'text' && b.attachments?.some((r) => r.id === attachmentId),
      ),
    pickFiles: pickImageFiles,
    media: deps.media,
  })
}
