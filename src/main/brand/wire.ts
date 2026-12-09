import { join } from 'node:path'
import { app, BrowserWindow, dialog } from 'electron'
import { FONT_EXTENSIONS, LOGO_EXTENSIONS } from '@shared/brand'
import type { BrandAssetRole } from '@shared/brand'
import type { GenerationStore } from '../generations/store'
import type { CollectionStore } from '../collections/store'
import { createBrandAssets } from './assets'
import { createBrandService } from './service'
import type { BrandService } from './service'
import { createBrandStore } from './store'
import type { BrandStore } from './store'
import { generationDependents } from './usage'

/** The native open dialog is shown here, in main, over the focused window (the renderer never touches files). */
export const pickFile = async (role: BrandAssetRole): Promise<string | undefined> => {
  const options = {
    properties: ['openFile' as const],
    title: role === 'logo' ? 'Choose a logo' : 'Choose a font you have the right to use',
    filters:
      role === 'logo'
        ? [{ name: 'Logo', extensions: [...LOGO_EXTENSIONS] }]
        : [{ name: 'Font', extensions: [...FONT_EXTENSIONS] }],
  }
  const win = BrowserWindow.getFocusedWindow()
  const result = win
    ? await dialog.showOpenDialog(win, options)
    : await dialog.showOpenDialog(options)
  return result.canceled ? undefined : result.filePaths[0]
}

/** Brand kits as folders under `<userData>/data/brand-kits`; deleted kits go to the shared trash. */
export function createRealBrandStore(): BrandStore {
  const data = join(app.getPath('userData'), 'data')
  return createBrandStore({ root: join(data, 'brand-kits'), trashRoot: join(data, 'trash') })
}

export function createRealBrand(deps: {
  store: BrandStore
  generations: GenerationStore
  collections?: Pick<CollectionStore, 'usingKit' | 'clearKit'>
}): BrandService {
  return createBrandService({
    store: deps.store,
    assets: createBrandAssets({ store: deps.store, pickFile }),
    dependents: [generationDependents(deps.generations)],
    collections: deps.collections,
  })
}
