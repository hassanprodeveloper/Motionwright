import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Divider } from '@astryxdesign/core/Divider'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandSessionListItem } from '@shared/brand-session'
import { lastChangeLabel } from '../lib/brand-view'

type Props = {
  draft: BrandSessionListItem
  onContinue: () => void
  onDiscard: () => void
}

/** A kit still being made with the assistant: same size as a kit card, marked Draft, not usable yet. */
export function BrandDraftCard({ draft, onContinue, onDiscard }: Props) {
  return (
    <Card minHeight={220}>
      <Stack gap={3}>
        <Stack gap={2}>
          <div>
            <Badge label="Draft" variant="warning" />
          </div>
          <Heading level={3} maxLines={2}>
            {draft.name}
          </Heading>
          <Text type="supporting">Finish this kit with the assistant to use it in a video.</Text>
        </Stack>
        <Divider />
        <Text type="supporting">{lastChangeLabel(draft.updatedAt)}</Text>
        <Stack direction="horizontal" gap={2}>
          <Button label="Continue" variant="primary" size="sm" onClick={onContinue} />
          <Button label="Discard" variant="ghost" size="sm" onClick={onDiscard} />
        </Stack>
      </Stack>
    </Card>
  )
}
