import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Text } from '@astryxdesign/core/Text'
import type { Queued } from '../lib/chat-queue'

type Props = {
  items: readonly Queued[]
  /** The last turn failed, so queued messages wait until the user decides. */
  isPaused: boolean
  onEdit: (id: string) => void
  onCancel: (id: string) => void
  onSendNow: (id: string) => void
}

const clamp = {
  overflow: 'hidden',
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflowWrap: 'anywhere',
  minWidth: 0,
  flex: '1 1 auto',
} as const

/** Messages written while Claude works, waiting above the composer: edit, cancel, or send now. */
export function QueuedCards({ items, isPaused, onEdit, onCancel, onSendNow }: Props) {
  if (items.length === 0) return null
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-2)' }} aria-label="Queued messages">
      {items.map((item, i) => (
        <Card key={item.id} padding={2}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
            <Text type="supporting" size="sm">
              {i === 0 && isPaused ? 'Paused' : 'Queued'}
            </Text>
            <div style={clamp}>
              <Text>{item.text}</Text>
            </div>
            <Button label="Edit" size="sm" variant="ghost" onClick={() => onEdit(item.id)} />
            <IconButton
              label="Cancel queued message"
              size="sm"
              variant="ghost"
              icon={<Icon icon="close" />}
              onClick={() => onCancel(item.id)}
            />
            <Button label="Send now" size="sm" onClick={() => onSendNow(item.id)} />
          </div>
        </Card>
      ))}
    </div>
  )
}
