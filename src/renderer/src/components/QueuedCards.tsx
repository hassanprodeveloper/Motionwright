import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Text } from '@astryxdesign/core/Text'
import type { QueuedMessage } from '@shared/blocks-stream'
import { attachmentViews } from '../lib/attach-view'
import { AttachmentThumbs } from './AttachmentThumbs'

type Props = {
  generationId: string
  items: readonly QueuedMessage[]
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
export function QueuedCards({ generationId, items, onEdit, onCancel, onSendNow }: Props) {
  if (items.length === 0) return null
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-2)' }} aria-label="Queued messages">
      {items.map((item) => (
        <Card key={item.id} variant="muted" padding={2}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
            <Text type="supporting" size="sm">
              Queued
            </Text>
            {item.attachments && (
              <AttachmentThumbs
                align="start"
                attachments={attachmentViews(generationId, item.attachments)}
                maxShown={2}
                size="2rem"
              />
            )}
            <div style={clamp}>
              <Text>{item.text || 'Images'}</Text>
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
