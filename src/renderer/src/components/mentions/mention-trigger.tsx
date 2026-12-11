import type { ReactElement } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import type { ChatComposerToken, ChatComposerTrigger } from '@astryxdesign/core/Chat'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import type { SearchableItem } from '@astryxdesign/core/Typeahead'
import { Element } from '@shared/elements'
import type { Mention } from '@shared/elements'
import { ELEMENT_KIND_LABEL } from '@shared/assets/library'
import { KIND_ICON, createMentionSource, toMention } from '../../lib/mentions/mention-view'
import { KindGlyph } from './KindGlyph'

export type MentionTriggerOptions = {
  /** The current library (`elements:list`, refreshed on `elements:changed`). */
  getElements: () => readonly Element[]
  /** Called with the picked element; the composer keeps it with `addMention`. */
  onPick: (mention: Mention) => void
}

/**
 * An `@Name` badge token. Astryx renders it through `render` (our kind glyph); `label` and `icon` (the
 * KIND_ICON name) stay on the token so callers and tests can read what it shows.
 */
function tokenOf(element: Pick<Element, 'kind' | 'name'>): ChatComposerToken {
  const token = {
    value: `@${element.name}`,
    label: element.name,
    icon: KIND_ICON[element.kind],
    render: () => <Badge label={element.name} icon={<KindGlyph kind={element.kind} />} />,
  }
  return token
}

const elementOf = (item: SearchableItem): Element | undefined => {
  const parsed = Element.safeParse(item.auxiliaryData)
  return parsed.success ? parsed.data : undefined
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
  return {
    character: '@',
    hasMultiWordQuery: true,
    menuLabel: 'Elements',
    emptySearchText: 'No elements match. Import one in the Library.',
    searchSource: createMentionSource(options.getElements),
    renderItem: (item) => {
      const element = elementOf(item)
      return element ? <MentionItem element={element} /> : item.label
    },
    onSelect: (item) => {
      const element = elementOf(item)
      if (!element) return item.label
      options.onPick(toMention(element))
      return tokenOf(element)
    },
    deserialize: (value) => {
      const name = value.replace(/^@/, '')
      const element = options.getElements().find((e) => e.name === name)
      return element ? tokenOf(element) : null
    },
  }
}

/** One picker row: kind `Icon` (KIND_ICON), the name, and the kind label ("Logo"). */
export function MentionItem(props: { element: Element }): ReactElement {
  const { kind, name } = props.element
  return (
    <span data-kind={kind}>
      <HStack gap={2} vAlign="center">
        <KindGlyph kind={kind} />
        <Text>{name}</Text>
        <Text type="supporting" color="secondary">
          {ELEMENT_KIND_LABEL[kind]}
        </Text>
      </HStack>
    </span>
  )
}
