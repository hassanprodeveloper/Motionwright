import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { Collection, CollectionName, MAX_COLLECTIONS } from '@shared/assets/collections'
import { OutputRef } from '@shared/outputs'

export const collectionsDir = (dataDir: string): string => join(dataDir, 'collections')

export const collectionFile = (dataDir: string, id: string): string => {
  if (!z.uuid().safeParse(id).success) throw new Error('This collection does not exist.')
  return join(collectionsDir(dataDir), `${id}.json`)
}

export async function readCollection(dataDir: string, id: string): Promise<Collection | undefined> {
  try {
    const raw = JSON.parse(await readFile(collectionFile(dataDir, id), 'utf8')) as unknown
    const parsed = Collection.safeParse(raw)
    return parsed.success ? parsed.data : undefined
  } catch {
    return undefined
  }
}

export async function readCollections(dataDir: string): Promise<Collection[]> {
  const names = await readdir(collectionsDir(dataDir)).catch((): string[] => [])
  const ids = names.filter((n) => n.endsWith('.json')).map((n) => n.slice(0, -5))
  const all = await Promise.all(ids.map((id) => readCollection(dataDir, id).catch(() => undefined)))
  return all
    .filter((c): c is Collection => c !== undefined)
    .sort((a, b) => a.name.localeCompare(b.name))
}

export async function writeCollection(dataDir: string, c: Collection): Promise<Collection> {
  const valid = Collection.parse(c)
  await mkdir(collectionsDir(dataDir), { recursive: true })
  const target = collectionFile(dataDir, c.id)
  const tmp = `${target}.${randomUUID()}.tmp`
  await writeFile(tmp, JSON.stringify(valid, null, 2))
  await rename(tmp, target)
  return valid
}

/** A trimmed, unique (ignoring case) name, or a plain error (AC-14). */
export function checkName(name: string, others: Collection[]): string {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('The name is empty.')
  const parsed = CollectionName.safeParse(trimmed)
  if (!parsed.success) throw new Error('A collection name can have at most 60 characters.')
  if (others.some((c) => c.name.toLowerCase() === trimmed.toLowerCase()))
    throw new Error(`A collection named "${trimmed}" already exists.`)
  return trimmed
}

export function checkRoom(all: Collection[]): void {
  if (all.length >= MAX_COLLECTIONS)
    throw new Error(`You can have at most ${String(MAX_COLLECTIONS)} collections.`)
}

/** Saved on the `collection` trash item, so its restore re-adds the membership. */
export const CollectionTrashExtra = z.object({
  collectionId: z.uuid(),
  members: z.array(OutputRef),
})
