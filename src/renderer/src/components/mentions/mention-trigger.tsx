import type { ReactElement } from 'react'
import type { ChatComposerTrigger } from '@astryxdesign/core/Chat'
import type { Element, Mention } from '@shared/elements'
import { pending } from '@shared/assets/pending'

export type MentionTriggerOptions = {
  /** The current library (`elements:list`, refreshed on `elements:changed`). */
  getElements: () => readonly Element[]
  /** Called with the picked element; the composer keeps it with `addMention`. */
  onPick: (mention: Mention) => void
}

/**
 * The `@` trigger W4 passes to Astryx `ChatComposerInput`/`ChatComposer` `triggers` (PRD R7). Astryx owns
 * the caret, popover, filtering-as-you-type calls and keyboard (Up/Down/Enter/Escape). This config:
 * `character: '@'`, `hasMultiWordQuery: true` (names have spaces), `menuLabel: 'Elements'`,
 * `searchSource: createMentionSource(getElements)`, `renderItem` = `MentionItem`,
 * `onSelect` → `onPick(toMention(el))` and a badge token `{ value: '@<name>', label: <name>, icon }`,
 * `deserialize('@<name>')` → that token for a known name, else null, and
 * `emptySearchText` "No elements match. Import one in the Library."
 */
export function mentionTrigger(options: MentionTriggerOptions): ChatComposerTrigger {
  return pending('mentionTrigger', options)
}

/** One picker row: kind `Icon` (KIND_ICON), the name, and the kind label ("Logo"). */
export function MentionItem(props: { element: Element }): ReactElement {
  return pending('MentionItem', props)
}
