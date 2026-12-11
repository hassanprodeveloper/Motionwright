import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { TRASH_DAYS, TrashKind } from '@shared/assets/storage'
import type { TrashItem } from '@shared/assets/storage'
import { sizeOf } from '../disk'

/** `trash.json` beside `content/` inside `<data>/trash/<trashId>/`. */
export const TrashMetaSchema = z.object({
  id: z.string().min(1),
  kind: TrashKind,
  title: z.string(),
  deletedAt: z.iso.datetime(),
  origins: z.array(z.string().min(1)).min(1),
  extra: z.record(z.string(), z.unknown()).optional(),
})
export type TrashMetaRecord = z.infer<typeof TrashMetaSchema>

export const DAY_MS = 86_400_000

export const trashRoot = (dataDir: string): string => join(dataDir, 'trash')
export const itemDir = (dataDir: string, id: string): string => join(trashRoot(dataDir), id)
/** Where origin number `i` of an item is kept. */
export const contentPath = (dataDir: string, id: string, i: number): string =>
  join(itemDir(dataDir, id), 'content', String(i))

/** A plain error for a kind the trash does not know. */
export function parseKind(kind: string): TrashKind {
  const parsed = TrashKind.safeParse(kind)
  if (!parsed.success) throw new Error(`A "${kind}" cannot go to the trash.`)
  return parsed.data
}

export async function writeMeta(dataDir: string, meta: TrashMetaRecord): Promise<void> {
  await mkdir(itemDir(dataDir, meta.id), { recursive: true })
  await writeFile(join(itemDir(dataDir, meta.id), 'trash.json'), JSON.stringify(meta, null, 2))
}

export async function readMeta(dataDir: string, id: string): Promise<TrashMetaRecord | undefined> {
  try {
    const raw = await readFile(join(itemDir(dataDir, id), 'trash.json'), 'utf8')
    const parsed = TrashMetaSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : undefined
  } catch {
    return undefined
  }
}

/** Every readable item, newest first. */
export async function readAll(dataDir: string): Promise<TrashMetaRecord[]> {
  const ids = await readdir(trashRoot(dataDir)).catch((): string[] => [])
  const metas = await Promise.all(ids.map((id) => readMeta(dataDir, id)))
  return metas
    .filter((m): m is TrashMetaRecord => m !== undefined)
    .sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
}

export const expiresAt = (meta: TrashMetaRecord): string =>
  new Date(Date.parse(meta.deletedAt) + TRASH_DAYS * DAY_MS).toISOString()

export async function toItem(dataDir: string, meta: TrashMetaRecord): Promise<TrashItem> {
  return {
    id: meta.id,
    kind: meta.kind,
    name: meta.title,
    deletedAt: meta.deletedAt,
    expiresAt: expiresAt(meta),
    bytes: await sizeOf(join(itemDir(dataDir, meta.id), 'content')),
    restorable: true,
  }
}
