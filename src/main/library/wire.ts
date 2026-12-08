import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { app, BrowserWindow, dialog } from 'electron'
import type { GenerationStore } from '../generations/store'
import { createStateStore } from '../modules/state'
import { createImporter, IMPORT_EXTENSIONS } from './import'
import { parseProbe, probeArgs } from './probe'
import type { Probe } from './probe'
import { createLibraryService } from './service'
import type { LibraryService } from './service'
import { createLibraryStore } from './store'
import type { LibraryStore } from './store'

/** The native open dialog is shown here, in main, over the focused window (the renderer never touches files). */
const pickFile = async (): Promise<string | undefined> => {
  const options = {
    properties: ['openFile' as const],
    filters: [{ name: 'Audio', extensions: IMPORT_EXTENSIONS }],
  }
  const win = BrowserWindow.getFocusedWindow()
  const result = win
    ? await dialog.showOpenDialog(win, options)
    : await dialog.showOpenDialog(options)
  return result.canceled ? undefined : result.filePaths[0]
}

/** The two libraries as folders under `<userData>/data/libraries`; deleted entries go to the shared trash. */
export function createRealLibraryStore(): LibraryStore {
  const data = join(app.getPath('userData'), 'data')
  return createLibraryStore({ root: join(data, 'libraries'), trashRoot: join(data, 'trash') })
}

/** Real-process wiring of the library service with the ffprobe the setup page installed. */
export function createRealLibrary(deps: {
  store: LibraryStore
  generations: GenerationStore
  presetsReady: () => Promise<boolean>
}): LibraryService {
  const { store } = deps
  const state = createStateStore(join(app.getPath('userData'), 'tools'))
  const probe: Probe = async (file) => {
    const entry = (await state.load()).installed.ffprobe
    if (!entry || !existsSync(entry.binPath))
      throw new Error('Set up the render tools first: ffprobe is missing.')
    return new Promise((resolve) =>
      execFile(entry.binPath, probeArgs(file), { timeout: 30_000 }, (_error, stdout) =>
        resolve(parseProbe(stdout)),
      ),
    )
  }
  const importer = createImporter({
    store,
    pickFile,
    probe,
    sizeOf: async (f) => (await stat(f)).size,
  })
  const settingsInUse = async () =>
    Promise.all((await deps.generations.list()).map((g) => deps.generations.readSettings(g.id)))
  return createLibraryService({ store, importer, settingsInUse, presetsReady: deps.presetsReady })
}
