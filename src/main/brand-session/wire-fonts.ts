import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { dialog, BrowserWindow } from 'electron'
import { FONT_EXTENSIONS } from '@shared/brand'
import type { BrandAssetRole } from '@shared/brand'
import type { BrandAssets } from '../brand/assets'
import type { BrandStore } from '../brand/store'
import { createFontGate } from '../fonts/gate'
import { fetchFontBytes, inspectFont, readSystemFonts } from '../fonts/real'
import { createFontsService } from '../fonts/service'
import { createSessionFonts } from '../fonts/session-fonts'
import { createSystemFonts } from '../fonts/system-fonts'
import { createFontActions } from './service-fonts'
import type { BrandSessionStore } from './store'

const pickFont = async (): Promise<string | undefined> => {
  const options = {
    properties: ['openFile' as const],
    title: 'Choose a font',
    filters: [{ name: 'Font', extensions: [...FONT_EXTENSIONS] }],
  }
  const win = BrowserWindow.getFocusedWindow()
  const r = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  return r.canceled ? undefined : r.filePaths[0]
}

/** The check that guards the draft's fonts (used by the agent's tools too), created before the tools exist. */
export function createRealFontGate(store: BrandSessionStore) {
  const system = createSystemFonts(readSystemFonts)
  const files = createSessionFonts(store.folder)
  const gate = createFontGate({
    system,
    store: files,
    fetchBytes: fetchFontBytes,
    inspect: inspectFont,
  })
  return { gate, files, list: createFontsService({ system, mine: (id) => files.list(id) }) }
}

type Deps = {
  store: BrandSessionStore
  brandStore: BrandStore
  gate: ReturnType<typeof createRealFontGate>['gate']
  files: ReturnType<typeof createRealFontGate>['files']
  assets: Pick<BrandAssets, 'clearAsset'>
  importFile: (kitId: string, role: BrandAssetRole, path: string) => Promise<unknown>
}

/** What a brand session does with fonts in the real app: pick a file, copy it into the kit, remove it again. */
export const createRealFontActions = (d: Deps) =>
  createFontActions({
    store: d.store,
    gate: d.gate,
    files: d.files,
    pick: pickFont,
    inspect: inspectFont,
    importFont: (kitId, role, path) => d.importFile(kitId, `${role}-font`, path),
    clearFont: (kitId, role) => d.assets.clearAsset(kitId, `${role}-font`),
    readKitFont: async (kit, role) => {
      const file = kit.fonts[role].asset
      return file
        ? readFile(join(d.brandStore.assetsDir(kit.id), file)).catch(() => undefined)
        : undefined
    },
  })
