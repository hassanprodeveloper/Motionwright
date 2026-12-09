import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { Collection, CollectionInput, MAX_COLLECTIONS } from '@shared/collection'

export type CollectionStore = {
  /** Newest updated first. An invalid file is skipped and reported through `onSkip`. */
  list: () => Promise<Collection[]>
  get: (id: string) => Promise<Collection | undefined>
  create: (input: CollectionInput) => Promise<Collection>
  update: (id: string, input: CollectionInput) => Promise<Collection>
  /** Moves the file to the trash and returns the trash id. */
  remove: (id: string) => Promise<string>
  restore: (trashId: string) => Promise<void>
  /** Names of the collections that use the brand kit. */
  usingKit: (kitId: string) => Promise<string[]>
  /** Sets `brandKitId` to null in every collection that uses the kit; returns their names. */
  clearKit: (kitId: string) => Promise<string[]>
}

type Deps = { root: string; trashRoot: string; onSkip?: (reason: string) => void }

const isId = (id: string): boolean => z.uuid().safeParse(id).success
const TRASH = /^collection-([0-9a-f-]{36})-\d+$/i

/** Collections as plain files (ADR 0002): `<root>/<id>.json`. Membership is on each generation, not here. */
export function createCollectionStore({
  root,
  trashRoot,
  onSkip = (reason) => console.warn(`[collections] skipped a file: ${reason}`),
}: Deps): CollectionStore {
  const file = (id: string): string => join(root, `${id}.json`)

  const get = async (id: string): Promise<Collection | undefined> => {
    if (!isId(id)) return undefined
    try {
      return Collection.parse(JSON.parse(await readFile(file(id), 'utf8')))
    } catch {
      return undefined
    }
  }

  const write = async (c: Collection): Promise<void> => {
    await mkdir(root, { recursive: true })
    await writeFile(`${file(c.id)}.tmp`, JSON.stringify(c, null, 2))
    await rename(`${file(c.id)}.tmp`, file(c.id))
  }

  const list = async (): Promise<Collection[]> => {
    const names = (await readdir(root).catch(() => [])).filter((n) => n.endsWith('.json'))
    const all: Collection[] = []
    for (const name of names) {
      try {
        all.push(Collection.parse(JSON.parse(await readFile(join(root, name), 'utf8'))))
      } catch (error) {
        onSkip(`${name}: ${error instanceof Error ? error.message.slice(0, 120) : 'unreadable'}`)
      }
    }
    return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id))
  }

  const using = async (kitId: string): Promise<Collection[]> =>
    (await list()).filter((c) => c.brandKitId === kitId)

  return {
    list,
    get,
    create: async (raw) => {
      const parsed = CollectionInput.parse(raw)
      if ((await list()).length >= MAX_COLLECTIONS)
        throw new Error(`You can keep at most ${String(MAX_COLLECTIONS)} collections.`)
      const now = new Date().toISOString()
      const c = Collection.parse({
        ...parsed,
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
      })
      await write(c)
      return c
    },
    update: async (id, raw) => {
      const old = await get(id)
      if (!old) throw new Error('That collection was not found.')
      const next = Collection.parse({
        ...old,
        ...CollectionInput.parse(raw),
        updatedAt: new Date().toISOString(),
      })
      await write(next)
      return next
    },
    remove: async (id) => {
      if (!(await get(id))) throw new Error('That collection was not found.')
      const trashId = `collection-${id}-${String(Date.now())}`
      await mkdir(join(trashRoot, trashId), { recursive: true })
      await rename(file(id), join(trashRoot, trashId, 'collection.json'))
      return trashId
    },
    restore: async (trashId) => {
      const id = TRASH.exec(trashId)?.[1]
      const from = join(trashRoot, trashId, 'collection.json')
      if (
        !id ||
        !(await stat(from).then(
          () => true,
          () => false,
        ))
      )
        throw new Error('This collection is no longer in the trash.')
      if (await get(id)) throw new Error('A collection with this id already exists.')
      await mkdir(root, { recursive: true })
      await rename(from, file(id))
      await rm(join(trashRoot, trashId), { recursive: true, force: true })
    },
    usingKit: async (kitId) => (await using(kitId)).map((c) => c.name),
    clearKit: async (kitId) => {
      const hit = await using(kitId)
      for (const c of hit)
        await write({ ...c, brandKitId: null, updatedAt: new Date().toISOString() })
      return hit.map((c) => c.name)
    },
  }
}
