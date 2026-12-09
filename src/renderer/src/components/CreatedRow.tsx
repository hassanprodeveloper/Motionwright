import { Badge } from '@astryxdesign/core/Badge'
import { Card } from '@astryxdesign/core/Card'
import { Icon } from '@astryxdesign/core/Icon'
import { Stack, StackItem } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import { createdLine } from '../lib/context-line'

type Result = Extract<MessageBlock, { type: 'result' }>

/** The compact "what this turn made" card, in the template's artifact-card shape: icon, title, kind. */
export function CreatedRow({ block }: { block: Result }) {
  return (
    <Card variant="muted" padding={3} maxWidth="22.5rem">
      <Stack direction="horizontal" gap={3} vAlign="center">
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
      </Stack>
    </Card>
  )
}
