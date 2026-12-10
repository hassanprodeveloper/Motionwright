import type { Element, Mention } from '@shared/elements'
import type { NameLookup } from '@shared/assets/library'
import type { ElementResolver } from '../harness/ports'
import { todo } from '../assets/pending'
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

export function createElementResolver(deps: ResolverDeps): ElementLibrary {
  return {
    get: (ref) => todo('ElementLibrary.get', deps, ref),
    resolve: (ref) => todo('ElementLibrary.resolve', ref),
    search: (query, kinds) => todo('ElementLibrary.search', query, kinds),
    resolveMentions: (mentions) => todo('ElementLibrary.resolveMentions', mentions),
    findByName: (name, kinds) => todo('ElementLibrary.findByName', name, kinds),
  }
}
