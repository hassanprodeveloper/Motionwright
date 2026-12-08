import { cp, mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { BrandKit, BrandKitInput, MAX_BRAND_KITS } from '@shared/brand'

export type BrandStore = {
  /** Newest first. A folder with an unreadable kit.json is skipped (and reported through `onSkip`). */
  list: () => Promise<BrandKit[]>
  get: (id: string) => Promise<BrandKit | undefined>
  create: (input: BrandKitInput) => Promise<BrandKit>
  /** Changes the editable fields; the logo and uploaded fonts stay as they are. */
  update: (id: string, input: BrandKitInput) => Promise<BrandKit>
  duplicate: (id: string) => Promise<BrandKit>
  /** Moves the kit's folder to the trash (ADR 0009). */
  remove: (id: string) => Promise<void>
  /** Writes a whole kit (used by the asset import and clear). Bumps `updatedAt`. */
  save: (kit: BrandKit) => Promise<BrandKit>
  /** `<root>/<id>/assets`, where the kit's own files live. */
  assetsDir: (id: string) => string
}

type Deps = {
  root: string
  trashRoot: string
  onSkip?: (reason: string) => void
}

const isId = (id: string): boolean => z.uuid().safeParse(id).success

/** Brand kits as plain folders (ADR 0002): `<root>/<id>/kit.json` plus `assets/`. No index file; the folder is scanned. */
export function createBrandStore({
  root,
  trashRoot,
  onSkip = (reason) => console.warn(`[brand] skipped a kit: ${reason}`),
}: Deps): BrandStore {
  const dir = (id: string): string => join(root, id)
  const assetsDir = (id: string): string => join(dir(id), 'assets')

  const read = async (id: string): Promise<BrandKit | undefined> => {
    if (!isId(id)) return undefined
    try {
      return BrandKit.parse(JSON.parse(await readFile(join(dir(id), 'kit.json'), 'utf8')))
    } catch {
      return undefined
    }
  }

  const write = async (kit: BrandKit): Promise<void> => {
    await mkdir(dir(kit.id), { recursive: true })
    const file = join(dir(kit.id), 'kit.json')
    await writeFile(`${file}.tmp`, JSON.stringify(kit, null, 2))
    await rename(`${file}.tmp`, file)
  }

  const list = async (): Promise<BrandKit[]> => {
    const ids = await readdir(root).catch(() => [])
    const kits: BrandKit[] = []
    for (const id of ids) {
      try {
        kits.push(BrandKit.parse(JSON.parse(await readFile(join(dir(id), 'kit.json'), 'utf8'))))
      } catch (error) {
        onSkip(`${id}: ${error instanceof Error ? error.message.slice(0, 120) : 'unreadable'}`)
      }
    }
    return kits.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
  }

  const need = async (id: string): Promise<BrandKit> => {
    const kit = await read(id)
    if (!kit) throw new Error('That brand kit was not found.')
    return kit
  }

  const create: BrandStore['create'] = async (raw) => {
    const parsed = BrandKitInput.parse(raw)
    if ((await list()).length >= MAX_BRAND_KITS)
      throw new Error(`You can keep at most ${String(MAX_BRAND_KITS)} brand kits.`)
    const now = new Date().toISOString()
    const kit = BrandKit.parse({
      ...parsed,
      id: crypto.randomUUID(),
      logo: null,
      createdAt: now,
      updatedAt: now,
    })
    await write(kit)
    return kit
  }

  return {
    list,
    get: read,
    assetsDir,
    create,
    save: async (kit) => {
      const next = BrandKit.parse({ ...kit, updatedAt: new Date().toISOString() })
      await write(next)
      return next
    },
    update: async (id, raw) => {
      const old = await need(id)
      const parsed = BrandKitInput.parse(raw)
      const next = BrandKit.parse({
        ...old,
        ...parsed,
        fonts: {
          heading: { ...old.fonts.heading, family: parsed.fonts.heading.family },
          body: { ...old.fonts.body, family: parsed.fonts.body.family },
        },
        updatedAt: new Date().toISOString(),
      })
      await write(next)
      return next
    },
    duplicate: async (id) => {
      const old = await need(id)
      const copy = await create({ ...old, name: `Copy of ${old.name}`.slice(0, 60) })
      await cp(assetsDir(id), assetsDir(copy.id), { recursive: true }).catch(() => undefined)
      const full = BrandKit.parse({ ...old, ...copy, fonts: old.fonts, logo: old.logo })
      await write(full)
      return full
    },
    remove: async (id) => {
      await need(id)
      await mkdir(trashRoot, { recursive: true })
      await rename(dir(id), join(trashRoot, `brand-${id}-${Date.now()}`))
    },
  }
}
