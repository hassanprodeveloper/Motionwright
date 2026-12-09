import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { TRASH_DAYS } from '@shared/storage'
import type { TrashItem } from '@shared/storage'
import type { StorageFs } from './fs'
import { parseTrashName, stampToDate } from './trash-names'
import type { TrashName } from './trash-names'
import { dirSize } from './usage'

export type TrashDeps = {
  /** `<userData>/data`. */
  dataRoot: string
  fs: StorageFs
  now: () => Date
  /** The live title of a generation, for naming its rolled back versions. */
  titleOf: (generationId: string) => Promise<string | undefined>
}

/** A trash item on disk, with what restore and empty need. */
export type TrashEntry = {
  item: TrashItem
  /** The folder to delete. */
  path: string
  /** The generation a version set belongs to. */
  generationId?: string
  /** The version folders of a version set, oldest first. */
  versions?: string[]
  /** The folder name of a global trash item, or the stamp of a version set. */
  folder: string
  parsed?: TrashName
}

const DAY_MS = 86_400_000

async function readName(path: string, field: string, fallback: string): Promise<string> {
  try {
    const value: unknown = JSON.parse(await readFile(path, 'utf8'))
    const name =
      value && typeof value === 'object' ? (value as Record<string, unknown>)[field] : undefined
    return typeof name === 'string' && name ? name : fallback
  } catch {
    return fallback
  }
}

const FILE_OF = {
  generation: ['generation.json', 'title'],
  library: ['entry.json', 'name'],
  'brand-kit': ['kit.json', 'name'],
  collection: ['collection.json', 'name'],
} as const

/** Both trashes as one list (ADR 0009): the global `data/trash/` and each generation's `.trash/`. */
export async function scanTrash({ dataRoot, fs, titleOf }: TrashDeps): Promise<TrashEntry[]> {
  const entries: TrashEntry[] = []
  const expires = (at: Date): string => new Date(at.getTime() + TRASH_DAYS * DAY_MS).toISOString()
  const root = join(dataRoot, 'trash')
  for (const e of await fs.list(root).catch(() => [])) {
    const parsed = e.kind === 'dir' ? parseTrashName(e.name) : undefined
    if (!parsed) continue
    const path = join(root, e.name)
    const [file, field] = FILE_OF[parsed.kind]
    const name = await readName(
      join(path, file),
      field,
      parsed.kind === 'generation' ? 'Deleted video' : parsed.kind,
    )
    entries.push({
      path,
      folder: e.name,
      parsed,
      item: {
        id: `t:${e.name}`,
        kind: parsed.kind,
        name,
        deletedAt: parsed.deletedAt.toISOString(),
        expiresAt: expires(parsed.deletedAt),
        bytes: (await dirSize(fs, path)).bytes,
        restorable: true,
      },
    })
  }
  const generations = join(dataRoot, 'generations')
  for (const g of await fs.list(generations).catch(() => [])) {
    if (g.kind !== 'dir') continue
    const base = join(generations, g.name, '.trash')
    for (const s of await fs.list(base).catch(() => [])) {
      const deletedAt = s.kind === 'dir' ? stampToDate(s.name) : undefined
      if (!deletedAt) continue
      const versions = (await fs.list(join(base, s.name)).catch(() => []))
        .filter((v) => v.kind === 'dir' && /^v[1-9]\d*$/.test(v.name))
        .map((v) => v.name)
        .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
      const title = (await titleOf(g.name)) ?? 'Video'
      const live = (await fs.list(join(generations, g.name, 'versions')).catch(() => [])).map(
        (v) => v.name,
      )
      const taken = versions.filter((v) => live.includes(v))
      entries.push({
        path: join(base, s.name),
        folder: s.name,
        generationId: g.name,
        versions,
        item: {
          id: `v:${g.name}:${s.name}`,
          kind: 'version-set',
          name: `${title}: ${versions.join(', ')}`,
          deletedAt: deletedAt.toISOString(),
          expiresAt: expires(deletedAt),
          bytes: (await dirSize(fs, join(base, s.name))).bytes,
          restorable: taken.length === 0,
          ...(taken.length
            ? {
                reason: `A newer version already uses ${taken.join(', ')}, so these cannot come back.`,
              }
            : {}),
        },
      })
    }
  }
  return entries.sort((a, b) => b.item.deletedAt.localeCompare(a.item.deletedAt))
}
