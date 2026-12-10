import type { Element, ElementKind } from '@shared/elements'
import type { TrashStore } from '../assets/trash/store'
import { todo } from '../assets/pending'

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

export function createElementStore(deps: ElementStoreDeps): ElementStore {
  return {
    add: (input) => todo('ElementStore.add', deps, input),
    get: (id) => todo('ElementStore.get', id),
    list: (kind) => todo('ElementStore.list', kind),
    rename: (id, name) => todo('ElementStore.rename', id, name),
    setTags: (id, tags) => todo('ElementStore.setTags', id, tags),
    remove: (id) => todo('ElementStore.remove', id),
    absolutePath: (element) => todo('ElementStore.absolutePath', element),
    bytes: (element) => todo('ElementStore.bytes', element),
  }
}
