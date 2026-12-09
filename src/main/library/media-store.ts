import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { ATTACH_LIMITS, EXTENSION_OF } from '@shared/attachments'
import type { AttachRejection } from '@shared/attachments'
import { EntryName } from '@shared/library'
import { MediaEntry } from '@shared/media-library'
import { checkImage, cleanName } from '../attachments/check'
import type { ImageTools } from '../attachments/images'

const Index = z.object({ entries: z.array(MediaEntry) })
type Deps = { root: string; trashRoot: string; images: ImageTools }
export type AddMedia = { ok: true; entry: MediaEntry } | ({ ok: false } & AttachRejection)
export type MediaStore = ReturnType<typeof createMediaStore>

const safeJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/**
 * The Reference media library as plain folders (spec 026, same pattern as voices and music):
 * `<root>/media/index.json` plus `<id>/image.<ext>` and `thumb.jpg`. The index is written atomically; a
 * corrupt one is kept aside and rebuilt empty. Delete moves the folder to the shared trash.
 */
export function createMediaStore({ root, trashRoot, images }: Deps) {
  const dir = join(root, 'media')
  const folder = (id: string): string => join(dir, id)

  const load = async (): Promise<MediaEntry[]> => {
    const file = join(dir, 'index.json')
    let text: string
    try {
      text = await readFile(file, 'utf8')
    } catch {
      return []
    }
    const parsed = Index.safeParse(safeJson(text))
    if (parsed.success) return parsed.data.entries
    await rename(file, join(dir, `index.corrupt-${Date.now()}.json`))
    return []
  }
  const save = async (entries: MediaEntry[]): Promise<void> => {
    await mkdir(dir, { recursive: true })
    const file = join(dir, 'index.json')
    await writeFile(`${file}.tmp`, JSON.stringify({ entries }, null, 2))
    await rename(`${file}.tmp`, file)
  }
  const get = async (id: string): Promise<MediaEntry | undefined> =>
    (await load()).find((e) => e.id === id)

  return {
    list: load,
    get,
    /** Absolute path of the entry's image, for main only. */
    pathOf: (entry: Pick<MediaEntry, 'id' | 'file'>): string => join(folder(entry.id), entry.file),
    /** The bytes of an entry, for copying into a chat. */
    read: async (id: string): Promise<{ name: string; data: Buffer } | undefined> => {
      const entry = await get(id)
      const data = entry && (await readFile(join(folder(id), entry.file)).catch(() => undefined))
      return entry && data ? { name: entry.name, data } : undefined
    },
    add: async (rawName: string, data: Buffer): Promise<AddMedia> => {
      const fileName = cleanName(rawName, 'Image.png')
      const checked = checkImage(fileName, data, images)
      if (!checked.ok) return { ok: false, name: fileName, reason: checked.reason }
      const { seen } = checked
      const id = randomUUID()
      const thumb = images.thumbnail(data, ATTACH_LIMITS.thumbEdge)
      const entry: MediaEntry = {
        id,
        name: EntryName.parse(fileName.replace(/\.[^.]*$/, '').slice(0, 60) || 'Image'),
        file: `image.${EXTENSION_OF[seen.mime]}`,
        ...(thumb ? { thumb: 'thumb.jpg' } : {}),
        mime: seen.mime,
        bytes: data.length,
        width: seen.width,
        height: seen.height,
        sha256: createHash('sha256').update(data).digest('hex'),
        createdAt: new Date().toISOString(),
      }
      await mkdir(folder(id), { recursive: true })
      await writeFile(join(folder(id), entry.file), data)
      if (thumb) await writeFile(join(folder(id), 'thumb.jpg'), thumb)
      await save([...(await load()), entry])
      return { ok: true, entry }
    },
    rename: async (id: string, name: string): Promise<MediaEntry> => {
      const clean = EntryName.parse(name)
      const entries = await load()
      const found = entries.find((e) => e.id === id)
      if (!found) throw new Error('That image is not in the library.')
      const next = { ...found, name: clean }
      await save(entries.map((e) => (e.id === id ? next : e)))
      return next
    },
    remove: async (id: string): Promise<void> => {
      const entries = await load()
      const found = entries.find((e) => e.id === id)
      if (!found) throw new Error('That image is not in the library.')
      await mkdir(trashRoot, { recursive: true })
      await writeFile(join(folder(id), 'entry.json'), JSON.stringify(found, null, 2))
      await rename(folder(id), join(trashRoot, `library-media-${id}-${Date.now()}`))
      await save(entries.filter((e) => e.id !== id))
    },
    restore: async (trashFolder: string): Promise<MediaEntry> => {
      if (!/^library-media-[0-9a-f-]{36}-\d+$/.test(trashFolder))
        throw new Error('This is not a trashed library image.')
      const from = join(trashRoot, trashFolder)
      const entry = MediaEntry.parse(JSON.parse(await readFile(join(from, 'entry.json'), 'utf8')))
      if ((await load()).some((e) => e.id === entry.id))
        throw new Error('That image is already in the library.')
      await mkdir(dir, { recursive: true })
      await rename(from, folder(entry.id))
      await rm(join(folder(entry.id), 'entry.json'), { force: true })
      await save([...(await load()), entry])
      return entry
    },
  }
}
