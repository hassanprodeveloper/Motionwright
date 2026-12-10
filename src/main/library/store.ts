import { copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { z } from 'zod'
import type { Word } from '@shared/audio'
import { EntryName, LibraryEntry } from '@shared/library'
import type { LibraryName } from '@shared/library'

const Index = z.object({ entries: z.array(LibraryEntry) })

export type NewEntry = {
  source: string
  name: string
  seconds: number
  /** An own voice for speaking new scripts; leave out for a narration recording or a track. */
  kind?: 'voice'
  rightsConfirmedAt?: string
  /** The stored file name; by default the source's own name. */
  fileName?: string
}

export type LibraryStore = {
  list: (library: LibraryName) => Promise<LibraryEntry[]>
  get: (library: LibraryName, id: string) => Promise<LibraryEntry | undefined>
  add: (library: LibraryName, input: NewEntry) => Promise<LibraryEntry>
  rename: (library: LibraryName, id: string, name: string) => Promise<LibraryEntry>
  /** Moves the entry's folder to the trash (ADR 0009). */
  remove: (library: LibraryName, id: string) => Promise<void>
  /** Puts a trashed entry back (the trash folder name is `library-<name>-<id>-<time>`). */
  restore: (library: LibraryName, trashFolder: string) => Promise<LibraryEntry>
  setTranscript: (library: LibraryName, id: string, words: Word[]) => Promise<void>
  /** Absolute path of the entry's audio file. */
  filePath: (library: LibraryName, entry: Pick<LibraryEntry, 'id' | 'file'>) => string
}

type Deps = { root: string; trashRoot: string }

/** A plain file name: no folders, no odd characters, keeps the extension. */
const safeName = (original: string): string =>
  basename(original)
    .replace(/[^\w.\- ]+/g, '_')
    .slice(-80)

/**
 * Two libraries as plain folders (ADR 0013): `<root>/<library>/index.json` plus one folder per entry.
 * The index is written atomically; a corrupt one is kept as `index.corrupt-<time>.json` and rebuilt empty.
 */
export function createLibraryStore({ root, trashRoot }: Deps): LibraryStore {
  const dirOf = (library: LibraryName): string => join(root, library)
  const filePath: LibraryStore['filePath'] = (library, entry) =>
    join(dirOf(library), entry.id, entry.file)

  const load = async (library: LibraryName): Promise<LibraryEntry[]> => {
    const file = join(dirOf(library), 'index.json')
    let text: string
    try {
      text = await readFile(file, 'utf8')
    } catch {
      return []
    }
    const parsed = Index.safeParse(safeJson(text))
    if (parsed.success) return parsed.data.entries
    await rename(file, join(dirOf(library), `index.corrupt-${Date.now()}.json`))
    return []
  }

  const save = async (library: LibraryName, entries: LibraryEntry[]): Promise<void> => {
    await mkdir(dirOf(library), { recursive: true })
    const file = join(dirOf(library), 'index.json')
    await writeFile(`${file}.tmp`, JSON.stringify({ entries }, null, 2))
    await rename(`${file}.tmp`, file)
  }

  const change = async (
    library: LibraryName,
    id: string,
    update: (entry: LibraryEntry) => LibraryEntry,
  ): Promise<LibraryEntry> => {
    const entries = await load(library)
    const found = entries.find((e) => e.id === id)
    if (!found) throw new Error('That item is not in the library.')
    const next = update(found)
    await save(
      library,
      entries.map((e) => (e.id === id ? next : e)),
    )
    return next
  }

  return {
    list: load,
    get: async (library, id) => (await load(library)).find((e) => e.id === id),
    filePath,
    add: async (library, input) => {
      const id = crypto.randomUUID()
      const entry: LibraryEntry = {
        id,
        name: EntryName.parse(input.name),
        file: safeName(input.fileName ?? input.source),
        seconds: input.seconds,
        createdAt: new Date().toISOString(),
        source: 'upload',
        ...(input.kind ? { kind: input.kind } : {}),
        ...(input.rightsConfirmedAt ? { rightsConfirmedAt: input.rightsConfirmedAt } : {}),
      }
      await mkdir(join(dirOf(library), id), { recursive: true })
      await copyFile(input.source, filePath(library, entry))
      await save(library, [...(await load(library)), entry])
      return entry
    },
    rename: async (library, id, name) => {
      const clean = EntryName.parse(name)
      return await change(library, id, (e) => ({ ...e, name: clean }))
    },
    remove: async (library, id) => {
      const entries = await load(library)
      const found = entries.find((e) => e.id === id)
      if (!found) throw new Error('That item is not in the library.')
      await mkdir(trashRoot, { recursive: true })
      // The record travels with the files so the entry can come back (spec 016).
      await writeFile(join(dirOf(library), id, 'entry.json'), JSON.stringify(found, null, 2))
      await rename(
        join(dirOf(library), id),
        join(trashRoot, `library-${library}-${id}-${Date.now()}`),
      )
      await save(
        library,
        entries.filter((e) => e.id !== id),
      )
    },
    restore: async (library, trashFolder) => {
      if (!new RegExp(`^library-${library}-[0-9a-f-]{36}-\\d+$`).test(trashFolder))
        throw new Error('This is not a trashed library entry.')
      const from = join(trashRoot, trashFolder)
      const entry = LibraryEntry.parse(JSON.parse(await readFile(join(from, 'entry.json'), 'utf8')))
      if ((await load(library)).some((e) => e.id === entry.id))
        throw new Error('That item is already in the library.')
      await mkdir(dirOf(library), { recursive: true })
      await rename(from, join(dirOf(library), entry.id))
      await rm(join(dirOf(library), entry.id, 'entry.json'), { force: true })
      await save(library, [...(await load(library)), entry])
      return entry
    },
    setTranscript: async (library, id, words) => {
      await change(library, id, (e) => ({ ...e, transcript: words }))
    },
  }
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}
