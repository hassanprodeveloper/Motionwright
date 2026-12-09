import { Badge } from '@astryxdesign/core/Badge'
import { Card } from '@astryxdesign/core/Card'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { Icon } from '@astryxdesign/core/Icon'
import { Stack, StackItem } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import { createdLine } from '../lib/context-line'

type Result = Extract<MessageBlock, { type: 'result' }>

type Props = {
  block: Result
  /** Opens the preview panel on this version; without it the card is not a button. */
  onOpen?: () => void
}

/** The "what this turn made" card, as the template's artifact card: icon, title, kind, chevron. Opens the preview. */
export function CreatedRow({ block, onOpen }: Props) {
  const body = (
    <Stack direction="horizontal" gap={3} vAlign="center" width="100%">
      <Icon icon="check" size="md" color="success" />
      <StackItem size="fill">
        <Stack gap={0}>
          <Text type="label" weight="semibold">
            {createdLine(block)}
          </Text>
          <Text type="supporting" color="secondary">
            {block.stage === 'final' ? 'Final video' : 'Draft video'}
          </Text>
        </Stack>
      </StackItem>
      {block.removed && <Badge label="Rolled back" variant="neutral" />}
      {block.decision && (
        <Badge
          label={block.decision === 'approved' ? 'Approved' : 'Changes requested'}
          variant={block.decision === 'approved' ? 'success' : 'warning'}
        />
      )}
      {onOpen && <Icon icon="chevronRight" size="sm" color="secondary" />}
    </Stack>
  )
  return onOpen ? (
    <ClickableCard
      label={`Open ${createdLine(block)}`}
      onClick={onOpen}
      variant="muted"
      padding={3}
      maxWidth="22.5rem"
    >
      {body}
    </ClickableCard>
  ) : (
    <Card variant="muted" padding={3} maxWidth="22.5rem">
      {body}
    </Card>
  )
}
