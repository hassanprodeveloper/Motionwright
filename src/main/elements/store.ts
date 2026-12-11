import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { Element, ELEMENT_NAME_MAX, ElementKind } from '@shared/elements'
import type { TrashStore } from '../assets/trash/store'
import { insideFolder } from '../outputs/paths'

export type ElementStoreDeps = {
  /** The app data folder, `<userData>/data`. */
  dataDir: string
  now: () => Date
  newId: () => string
  trash: Pick<TrashStore, 'put'>
}

export type NewElement = {
  kind: ElementKind
  name: string
  /** Absolute path of the file to copy in; the source is never moved or changed. */
  from: string
  source: Element['source']
  tags?: string[]
  /** Audio and video length, when probed. */
  seconds?: number
}

/**
 * The element library as plain files: `<data>/library/<kind>/<id>/element.json` beside the copied file.
 * `Element.file` is `library/<kind>/<id>/<file name>`, relative to `<data>` (kernel `Element`).
 */
export type ElementStore = {
  add: (input: NewElement) => Promise<Element>
  get: (id: string) => Promise<Element | undefined>
  /** Newest first; one kind or all. Skips unreadable records. */
  list: (kind?: ElementKind) => Promise<Element[]>
  rename: (id: string, name: string) => Promise<Element>
  /** Trims, drops empties and duplicates (case-insensitive), at most 10. */
  setTags: (id: string, tags: string[]) => Promise<Element>
  /** Moves the element folder to the trash; returns the trash id. */
  remove: (id: string) => Promise<string>
  /** Absolute path of the element's file, checked to be inside its folder. */
  absolutePath: (element: Element) => string
  /** Size of the element's file in bytes. */
  bytes: (element: Element) => Promise<number>
}

const SAFE_ID = /^[0-9a-f-]{36}$/

/** Trimmed, unique ignoring case, at most 10 tags of at most 30 characters. */
export function cleanTags(tags: readonly string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of tags) {
    const tag = raw.trim().slice(0, 30).trim()
    if (!tag || seen.has(tag.toLowerCase())) continue
    seen.add(tag.toLowerCase())
    out.push(tag)
  }
  return out.slice(0, 10)
}

export function checkElementName(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('The name is empty.')
  if (trimmed.length > ELEMENT_NAME_MAX)
    throw new Error(`A name can have at most ${String(ELEMENT_NAME_MAX)} characters.`)
  return trimmed
}

export function createElementStore(deps: ElementStoreDeps): ElementStore {
  const dirOf = (kind: ElementKind, id: string): string => join(deps.dataDir, 'library', kind, id)
  const read = async (kind: ElementKind, id: string): Promise<Element | undefined> => {
    try {
      const raw = await readFile(join(dirOf(kind, id), 'element.json'), 'utf8')
      const parsed = Element.safeParse(JSON.parse(raw))
      return parsed.success ? parsed.data : undefined
    } catch {
      return undefined
    }
  }
  const write = async (el: Element): Promise<Element> => {
    const valid = Element.parse(el)
    const target = join(dirOf(valid.kind, valid.id), 'element.json')
    const tmp = `${target}.${randomUUID()}.tmp`
    await writeFile(tmp, JSON.stringify(valid, null, 2))
    await rename(tmp, target)
    return valid
  }
  const get = async (id: string): Promise<Element | undefined> => {
    if (!SAFE_ID.test(id)) return undefined
    for (const kind of ElementKind.options) {
      const found = await read(kind, id)
      if (found) return found
    }
    return undefined
  }
  const load = async (id: string): Promise<Element> => {
    const el = await get(id)
    if (!el) throw new Error('This element is not in the library.')
    return el
  }
  const listKind = async (kind: ElementKind): Promise<Element[]> => {
    const ids = await readdir(join(deps.dataDir, 'library', kind)).catch((): string[] => [])
    const all = await Promise.all(ids.map((id) => read(kind, id)))
    return all.filter((e): e is Element => e !== undefined)
  }
  const absolutePath = (el: Element): string =>
    insideFolder(dirOf(el.kind, el.id), basename(el.file))

  return {
    add: async (input) => {
      const id = deps.newId()
      const dir = dirOf(input.kind, id)
      const name = basename(input.from)
      await mkdir(dir, { recursive: true })
      try {
        await copyFile(input.from, join(dir, name))
        return await write({
          id,
          kind: input.kind,
          name: checkElementName(input.name),
          file: `library/${input.kind}/${id}/${name}`,
          source: input.source,
          ...(input.seconds ? { seconds: input.seconds } : {}),
          tags: cleanTags(input.tags ?? []),
          createdAt: deps.now().toISOString(),
        })
      } catch (error) {
        await rm(dir, { recursive: true, force: true })
        throw error
      }
    },
    get,
    list: async (kind) => {
      const kinds = kind ? [kind] : ElementKind.options
      const all = (await Promise.all(kinds.map(listKind))).flat()
      return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    },
    rename: async (id, name) => write({ ...(await load(id)), name: checkElementName(name) }),
    setTags: async (id, tags) => write({ ...(await load(id)), tags: cleanTags(tags) }),
    remove: async (id) => {
      const el = await load(id)
      return deps.trash.put(dirOf(el.kind, el.id), { kind: 'element', title: el.name })
    },
    absolutePath,
    bytes: async (el) => (await stat(absolutePath(el))).size,
  }
}
