import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { QueuedMessage } from '@shared/blocks-stream'

type Props = { queue: QueuedMessage[]; onCancel: (queuedId: string) => void }

/** AC-40: a card per waiting message ("Queued" or "Sending now") with a "Remove" button; nothing when empty. */
export function QueuedMessages({ queue, onCancel }: Props): ReactNode {
  if (queue.length === 0) return null
  return (
    <Stack gap={1.5}>
      {queue.map((item) => (
        <Card key={item.id} variant="muted" padding={2}>
          <Stack direction="horizontal" gap={2} align="center" justify="between">
            <Stack gap={0.5}>
              <Text type="supporting" size="sm">
                {item.mode === 'interrupt' ? 'Sending now' : 'Queued'}
              </Text>
              <Text>{item.text}</Text>
            </Stack>
            <Button label="Remove" size="sm" variant="ghost" onClick={() => onCancel(item.id)} />
          </Stack>
        </Card>
      ))}
    </Stack>
  )
}
