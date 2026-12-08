import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { BrandKit } from '@shared/brand'

const brandDir = (generationDir: string): string => join(generationDir, 'composition', 'brand')

/** Removes the generation's own copy of a kit (the user chose "No brand kit"). */
export async function removeSnapshot(generationDir: string): Promise<void> {
  await rm(join(generationDir, 'brand.json'), { force: true })
  await rm(brandDir(generationDir), { recursive: true, force: true })
}

/**
 * Gives the generation its own copy of the kit: `brand.json` plus `composition/brand/` with the logo and
 * fonts (ADR 0009, 0010). Replaces any earlier copy; this and `removeSnapshot` are the only writers.
 */
export async function snapshotKit(
  generationDir: string,
  kit: BrandKit,
  assetsDir: string,
): Promise<void> {
  await removeSnapshot(generationDir)
  const copy = async (file: string, to: string): Promise<void> => {
    await mkdir(join(brandDir(generationDir), to, '..'), { recursive: true })
    await copyFile(join(assetsDir, file), join(brandDir(generationDir), to))
  }
  if (kit.logo) await copy(kit.logo.file, `logo${extname(kit.logo.file)}`)
  for (const role of ['heading', 'body'] as const) {
    const asset = kit.fonts[role].asset
    if (asset) await copy(asset, join('fonts', `${role}${extname(asset)}`))
  }
  await writeFile(join(generationDir, 'brand.json'), JSON.stringify(kit, null, 2))
}

/** The kit the generation holds, or undefined when it has none or the file is unreadable. */
export async function readSnapshot(generationDir: string): Promise<BrandKit | undefined> {
  try {
    return BrandKit.parse(JSON.parse(await readFile(join(generationDir, 'brand.json'), 'utf8')))
  } catch {
    return undefined
  }
}
