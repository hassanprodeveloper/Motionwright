import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { app, BrowserWindow, dialog } from 'electron'
import type { GenerationStore } from '../generations/store'
import { installedFfmpeg, runTool } from '../audio/sample-wire'
import { createStateStore } from '../modules/state'
import { createOwnVoices } from '../voices/own'
import type { OwnVoices } from '../voices/own'
import { pickOwnVoiceFile } from '../voices/pick'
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

/** ffprobe from the Setup page's install; fails plainly when it is missing. */
export function createRealProbe(): Probe {
  const state = createStateStore(join(app.getPath('userData'), 'tools'))
  return async (file) => {
    const entry = (await state.load()).installed.ffprobe
    if (!entry || !existsSync(entry.binPath))
      throw new Error('Set up the render tools first: ffprobe is missing.')
    return new Promise((resolve) =>
      execFile(entry.binPath, probeArgs(file), { timeout: 30_000 }, (_error, stdout) =>
        resolve(parseProbe(stdout)),
      ),
    )
  }
}

/** The user's own voices over the library store, ffprobe and the ffmpeg the Setup page installed. */
export function createRealOwnVoices(store: LibraryStore): OwnVoices {
  const toolsDir = join(app.getPath('userData'), 'tools')
  return createOwnVoices({
    store,
    probe: createRealProbe(),
    ffmpeg: () => installedFfmpeg(toolsDir),
    run: runTool,
    pickFile: pickOwnVoiceFile,
  })
}

/** Real-process wiring of the library service with the ffprobe the setup page installed. */
export function createRealLibrary(deps: {
  store: LibraryStore
  generations: GenerationStore
}): LibraryService {
  const { store } = deps
  const probe = createRealProbe()
  const importer = createImporter({
    store,
    pickFile,
    probe,
    sizeOf: async (f) => (await stat(f)).size,
  })
  const settingsInUse = async () =>
    Promise.all((await deps.generations.list()).map((g) => deps.generations.readSettings(g.id)))
  return createLibraryService({ store, importer, settingsInUse })
}
