import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { app, BrowserWindow, dialog } from 'electron'
import type { ChatService } from '../chat/types'
import type { GenerationStore } from '../generations/store'
import { voiceEntries } from '../library/choices'
import type { LibraryStore } from '../library/store'
import { installedSamples } from '../voices/installed'
import { createBriefService } from './service'
import type { BriefService } from './service'

/** The save dialog is opened here, in main, over the focused window. */
async function saveText(defaultName: string, text: string): Promise<boolean> {
  const options = { defaultPath: defaultName, filters: [{ name: 'Markdown', extensions: ['md'] }] }
  const win = BrowserWindow.getFocusedWindow()
  const result = win
    ? await dialog.showSaveDialog(win, options)
    : await dialog.showSaveDialog(options)
  if (result.canceled) return false
  await writeFile(result.filePath, text)
  return true
}

/** Real-process wiring: the user's own voices and music decide which ids a brief may use. */
export function createRealBrief(deps: {
  generations: GenerationStore
  library: LibraryStore
  chat: ChatService
}): BriefService {
  return createBriefService({
    store: deps.generations,
    choices: async () => ({
      presets: [],
      samples: await installedSamples(join(app.getPath('userData'), 'tools')),
      ...(await voiceEntries(deps.library)),
      tracks: await deps.library.list('music'),
    }),
    appVersion: app.getVersion(),
    saveText,
    isBusy: deps.chat.isBusy,
  })
}
