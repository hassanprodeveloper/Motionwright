import type { ReactElement } from 'react'
import { Card } from '@astryxdesign/core/Card'
import { HStack } from '@astryxdesign/core/HStack'
import { MoreMenu } from '@astryxdesign/core/MoreMenu'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import type { ElementView } from '@shared/assets/library'
import { elementActions, elementFacts, mentionHint } from '../../lib/library/library-view'
import { ElementPreview } from './ElementPreview'

export type ElementAction = 'mention' | 'rename' | 'tags' | 'delete'

const MENU_LABEL: Record<ElementAction, string> = {
  mention: 'Copy @name',
  rename: 'Rename',
  tags: 'Edit tags',
  delete: 'Delete',
}

/**
 * One library element: its preview, name, `mentionHint`, `elementFacts` and tag `Token`s; the `MoreMenu`
 * offers what `elementActions` allows (pack voices only copy `@Name`; playing is the preview's own control).
 */
export function ElementCard(props: {
  element: ElementView
  onAction: (action: ElementAction) => void
}): ReactElement {
  const { element } = props
  const actions = elementActions(element).filter((a): a is ElementAction => a !== 'play')
  return (
    <Card>
      <VStack gap={2}>
        <ElementPreview element={element} />
        <HStack gap={2} vAlign="center" hAlign="between">
          <VStack gap={0.5}>
            <Text weight="semibold" maxLines={1}>
              {element.name}
            </Text>
            <Text type="supporting" color="secondary" maxLines={1}>
              {mentionHint(element)} · {elementFacts(element)}
            </Text>
          </VStack>
          <MoreMenu
            label={`Actions for ${element.name}`}
            items={actions.map((a) => ({
              label: MENU_LABEL[a],
              onClick: () => props.onAction(a),
            }))}
          />
        </HStack>
        {element.tags.length > 0 ? (
          <HStack gap={1} wrap="wrap">
            {element.tags.map((t) => (
              <Token key={t} label={t} size="sm" />
            ))}
          </HStack>
        ) : null}
      </VStack>
    </Card>
  )
}
