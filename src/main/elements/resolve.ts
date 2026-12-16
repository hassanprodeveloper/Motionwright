import type { Element, ElementRef, Mention } from '@shared/elements'
import type { NameLookup } from '@shared/assets/library'
import { ELEMENT_KIND_LABEL } from '@shared/assets/library'
import { searchElements } from '@shared/assets/element-search'
import type { ElementResolver } from '../harness/ports'
import { PACK_ID_PREFIX } from './pack-voices'
import type { PackVoices } from './pack-voices'
import type { ElementStore } from './store'

/** An element ready for a tool: its record plus the absolute file path (main only). */
export type ResolvedElement = { element: Element; path: string }

/**
 * The kernel `ElementResolver` (given to tools as `ctx.elements`) plus what the turn input and the agent's
 * name lookup need (PRD R7). Library and pack voices together. Never invents: a missing element or a kind
 * that does not match throws `ElementNotFound` with a plain message the agent can relay
 * ("The element @Logo is no longer in the library."). `search` ranks with `searchElements`.
 */
export type ElementLibrary = ElementResolver & {
  /** Keeps the order the user picked them in; the same element twice counts once. */
  resolveMentions: (mentions: readonly Mention[]) => Promise<ResolvedElement[]>
  /**
   * Looks up an `@Name` the agent wrote: exact (case-insensitive) name of one element → found; several →
   * ambiguous (ask the user); none → missing with up to 3 nearest suggestions.
   */
  findByName: (name: string, kinds?: readonly Element['kind'][]) => Promise<NameLookup>
}

export class ElementNotFound extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ElementNotFound'
  }
}

export type ResolverDeps = {
  store: Pick<ElementStore, 'get' | 'list' | 'absolutePath'>
  packs: Pick<PackVoices, 'list' | 'path'>
}

const strip = <E extends Element>(e: E): Element => {
  const { id, kind, name, file, source, seconds, tags, createdAt } = e
  return { id, kind, name, file, source, ...(seconds ? { seconds } : {}), tags, createdAt }
}

export function createElementResolver(deps: ResolverDeps): ElementLibrary {
  const find = async (id: string): Promise<Element | undefined> => {
    if (!id.startsWith(PACK_ID_PREFIX)) return deps.store.get(id)
    const pack = (await deps.packs.list()).find((e) => e.id === id)
    return pack ? strip(pack) : undefined
  }
  const get = async (ref: ElementRef): Promise<Element | undefined> => {
    const e = await find(ref.id)
    return e?.kind === ref.kind ? e : undefined
  }
  const pathOf = async (e: Element, label: string): Promise<string> => {
    const path = e.source === 'pack' ? await deps.packs.path(e.id) : deps.store.absolutePath(e)
    if (!path) throw new ElementNotFound(`The element ${label} is no longer in the library.`)
    return path
  }
  const resolveOne = async (ref: ElementRef, label: string): Promise<ResolvedElement> => {
    const e = await find(ref.id)
    if (!e) throw new ElementNotFound(`The element ${label} is no longer in the library.`)
    if (e.kind !== ref.kind) {
      const kind = ELEMENT_KIND_LABEL[ref.kind].toLowerCase()
      throw new ElementNotFound(`The element @${e.name} is not in the library as a ${kind}.`)
    }
    return { element: e, path: await pathOf(e, `@${e.name}`) }
  }
  const all = async (): Promise<Element[]> => [
    ...(await deps.store.list()),
    ...(await deps.packs.list()).map(strip),
  ]

  return {
    get,
    resolve: async (ref) => (await resolveOne(ref, 'you asked for')).path,
    search: async (query, kinds, limit) =>
      searchElements(await all(), query, {
        ...(kinds ? { kinds } : {}),
        ...(limit ? { limit } : {}),
      }),
    resolveMentions: async (mentions) => {
      const seen = new Set<string>()
      const out: ResolvedElement[] = []
      for (const m of mentions) {
        if (seen.has(m.id)) continue
        seen.add(m.id)
        out.push(await resolveOne(m, `@${m.name}`))
      }
      return out
    },
    findByName: async (name, kinds) => {
      const wanted = name.replace(/^@/, '').trim().toLowerCase()
      const pool = (await all()).filter((e) => !kinds?.length || kinds.includes(e.kind))
      const exact = pool.filter((e) => e.name.toLowerCase() === wanted)
      const [only] = exact
      if (only && exact.length === 1) return { status: 'found', element: only }
      if (exact.length > 1) return { status: 'ambiguous', candidates: exact }
      return { status: 'missing', suggestions: searchElements(pool, wanted, { limit: 3 }) }
    },
  }
}
