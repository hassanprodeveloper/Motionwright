import { readFile } from 'node:fs/promises'
import { BrandKit } from '@shared/brand-kit'
import type { Trash } from '../ports'
import { createBrandKitStore } from '../../tools/packs/brand-kit/store'

/**
 * `trash.onRestore('brand-kit', …)` (spec 051 AC-27, 053 Phase 2): the kit file is back at
 * `<data>/kits/<id>.json`; re-read it through W5's store so a valid kit is re-saved (version + 1) and shows
 * in `brand:list`. A file that is not a valid kit is left alone.
 */
export const registerBrandKitRestore = (trash: Pick<Trash, 'onRestore'>, dataDir: string): void => {
  trash.onRestore('brand-kit', async (restoredPath) => {
    const parsed = BrandKit.safeParse(JSON.parse(await readFile(restoredPath, 'utf8')))
    if (parsed.success) await createBrandKitStore(dataDir).restore(parsed.data)
  })
}
