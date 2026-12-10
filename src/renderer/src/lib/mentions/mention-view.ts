import type { SearchSource, SearchableItem } from '@astryxdesign/core/Typeahead'
import type { Element, ElementKind, Mention } from '@shared/elements'
import { pending } from '@shared/assets/pending'

/** A picker row: Astryx `SearchableItem` carrying the element. */
export type ElementItem = SearchableItem<Element>

/**
 * The `@` search source for Astryx `ChatComposerInput` triggers (ADR 0018: reuse, see spec 053 Prior art).
 * `search` ranks `getElements()` with `searchElements` (read on every call, so new imports show at once);
 * `bootstrap` gives the newest MENTION_RESULTS. Items: `{ id, label: name, auxiliaryData: element }`.
 */
export const createMentionSource = (
  getElements: () => readonly Element[],
): SearchSource<ElementItem> => pending('createMentionSource', getElements)

/** The Mention of one element (what the composer sends with the message). */
export const toMention = (element: Pick<Element, 'id' | 'kind' | 'name'>): Mention =>
  pending('toMention', element)

/** Adds a picked mention for the message: the same element once, at most MAX_MENTIONS_PER_MESSAGE. */
export const addMention = (picked: readonly Mention[], mention: Mention): Mention[] =>
  pending('addMention', picked, mention)

/** Drops mentions whose `@Name` is no longer in the text (the user deleted the token). */
export const keepMentionsInText = (picked: readonly Mention[], text: string): Mention[] =>
  pending('keepMentionsInText', picked, text)

/** Astryx icon name per kind, shown in the picker, on tokens and in the library. */
export const KIND_ICON: Record<ElementKind, string> = {
  image: 'image',
  logo: 'sparkles',
  font: 'type',
  voice: 'mic',
  music: 'music',
  video: 'film',
}
