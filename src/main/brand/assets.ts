import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { MAX_ASSET_BYTES } from '@shared/brand'
import type { BrandAssetRole, BrandKit } from '@shared/brand'
import { sniffFont, sniffLogo } from './sniff'
import type { BrandStore } from './store'

type Deps = {
  store: BrandStore
  /** The native open dialog, shown by main. Undefined when the user cancels. */
  pickFile: (role: BrandAssetRole) => Promise<string | undefined>
}

const FONT_NAME = { 'heading-font': 'heading', 'body-font': 'body' } as const

/** The file name a kit keeps for this role, from its record (undefined when nothing is uploaded). */
export const assetFile = (kit: BrandKit, role: BrandAssetRole): string | undefined =>
  role === 'logo' ? kit.logo?.file : kit.fonts[role === 'heading-font' ? 'heading' : 'body'].asset

/** Adds, replaces and removes a kit's logo and font files. Types are checked by content (spec 010). */
export function createBrandAssets({ store, pickFile }: Deps) {
  const need = async (id: string): Promise<BrandKit> => {
    const kit = await store.get(id)
    if (!kit) throw new Error('That brand kit was not found.')
    return kit
  }
  const dropOld = async (kit: BrandKit, role: BrandAssetRole, keep?: string): Promise<void> => {
    const old = assetFile(kit, role)
    if (old && old !== keep) await rm(join(store.assetsDir(kit.id), old), { force: true })
  }
  const withFont = (
    kit: BrandKit,
    role: 'heading-font' | 'body-font',
    asset?: string,
  ): BrandKit => {
    const key = role === 'heading-font' ? 'heading' : 'body'
    const font = { family: kit.fonts[key].family, ...(asset ? { asset } : {}) }
    return { ...kit, fonts: { ...kit.fonts, [key]: font } }
  }

  return {
    importAsset: async (id: string, role: BrandAssetRole): Promise<BrandKit | null> => {
      const kit = await need(id)
      const source = await pickFile(role)
      if (!source) return null
      if ((await stat(source)).size > MAX_ASSET_BYTES)
        throw new Error('This file is larger than 5 MB.')
      const bytes = await readFile(source)
      const found = role === 'logo' ? sniffLogo(bytes) : sniffFont(bytes)
      if ('error' in found) throw new Error(found.error)
      const file = `${role === 'logo' ? 'logo' : FONT_NAME[role]}.${found.ext}`
      await mkdir(store.assetsDir(id), { recursive: true })
      await writeFile(join(store.assetsDir(id), file), bytes)
      await dropOld(kit, role, file)
      const next =
        role === 'logo'
          ? {
              ...kit,
              logo: {
                file,
                width: 'width' in found ? found.width : 1,
                height: 'height' in found ? found.height : 1,
              },
            }
          : withFont(kit, role, file)
      return store.save(next)
    },
    clearAsset: async (id: string, role: BrandAssetRole): Promise<BrandKit> => {
      const kit = await need(id)
      await dropOld(kit, role)
      return store.save(role === 'logo' ? { ...kit, logo: null } : withFont(kit, role))
    },
    /** Absolute path of the uploaded file for a role, or undefined. */
    assetPath: async (id: string, role: BrandAssetRole): Promise<string | undefined> => {
      const file = assetFile(await need(id), role)
      return file ? join(store.assetsDir(id), file) : undefined
    },
  }
}

export type BrandAssets = ReturnType<typeof createBrandAssets>
