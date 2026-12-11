import type { SearchSource, SearchableItem } from '@astryxdesign/core/Typeahead'
import { MAX_MENTIONS_PER_MESSAGE } from '@shared/elements'
import type { Element, ElementKind, Mention } from '@shared/elements'
import { searchElements } from '@shared/assets/element-search'

/** A picker row: Astryx `SearchableItem` carrying the element. */
export type ElementItem = SearchableItem<Element>

/**
 * The `@` search source for Astryx `ChatComposerInput` triggers (ADR 0018: reuse, see spec 053 Prior art).
 * `search` ranks `getElements()` with `searchElements` (read on every call, so new imports show at once);
 * `bootstrap` gives the newest MENTION_RESULTS. Items: `{ id, label: name, auxiliaryData: element }`.
 */
export const createMentionSource = (
  getElements: () => readonly Element[],
): SearchSource<ElementItem> => {
  const toItem = (element: Element): ElementItem => ({
    id: element.id,
    label: element.name,
    auxiliaryData: element,
  })
  return {
    search: (query) => searchElements(getElements(), query).map(toItem),
    bootstrap: () => searchElements(getElements(), '').map(toItem),
  }
}

/** The Mention of one element (what the composer sends with the message). */
export const toMention = (element: Pick<Element, 'id' | 'kind' | 'name'>): Mention => ({
  id: element.id,
  kind: element.kind,
  name: element.name,
})

/** Adds a picked mention for the message: the same element once, at most MAX_MENTIONS_PER_MESSAGE. */
export const addMention = (picked: readonly Mention[], mention: Mention): Mention[] =>
  picked.some((m) => m.id === mention.id) || picked.length >= MAX_MENTIONS_PER_MESSAGE
    ? [...picked]
    : [...picked, mention]

/** Drops mentions whose `@Name` is no longer in the text (the user deleted the token). */
export const keepMentionsInText = (picked: readonly Mention[], text: string): Mention[] =>
  picked.filter((m) => text.includes(`@${m.name}`))

/** Astryx icon name per kind, shown in the picker, on tokens and in the library. */
export const KIND_ICON: Record<ElementKind, string> = {
  image: 'image',
  logo: 'sparkles',
  font: 'type',
  voice: 'mic',
  music: 'music',
  video: 'film',
}
