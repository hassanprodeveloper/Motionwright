import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { AttentionItem } from '../../lib/home-view'
import { ErrorState } from '../states/ErrorState'
import { GeneratingState } from '../states/GeneratingState'

type Props = {
  items: AttentionItem[]
  error: string | null
  onRetry: () => void
  onAction: (item: AttentionItem) => void
}

/** Problems and optional downloads only. Renders nothing when everything is healthy. */
export function AttentionCard({ items, error, onRetry, onAction }: Props) {
  if (error)
    return (
      <Stack gap={3}>
        <Heading level={2}>Needs attention</Heading>
        <ErrorState title="Could not check the tools" message={error} onRetry={onRetry} />
      </Stack>
    )
  if (items.length === 0) return null
  return (
    <Stack gap={3}>
      <Heading level={2}>Needs attention</Heading>
      <Card>
        <Stack gap={3}>
          {items.map((item) =>
            item.isBusy ? (
              <GeneratingState key={item.id} label={item.label} />
            ) : (
              <Stack key={item.id} direction="horizontal" hAlign="between" vAlign="center" gap={3}>
                <Stack direction="horizontal" gap={2} vAlign="center">
                  <Badge
                    label={item.tone === 'error' ? 'Problem' : 'Optional'}
                    variant={item.tone}
                  />
                  <Text>{item.label}</Text>
                </Stack>
                {item.action && (
                  <Button label={item.action.label} size="sm" onClick={() => onAction(item)} />
                )}
              </Stack>
            ),
          )}
        </Stack>
      </Card>
    </Stack>
  )
}
