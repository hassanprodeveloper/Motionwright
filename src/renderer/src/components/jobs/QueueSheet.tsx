import { Button } from '@astryxdesign/core/Button'
import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { QueueList } from './QueueList'
import type { QueueListProps } from './QueueList'

type Props = QueueListProps & {
  isOpen: boolean
  onClose: () => void
  /** "Pause all" is on (spec 054 AC-26). */
  pausedAll?: boolean
  onSetPausedAll?: (paused: boolean) => void
}

/** The queue as a slide-over from the bottom-bar button; the chat stays mounted underneath. */
export function QueueSheet({ isOpen, onClose, pausedAll = false, onSetPausedAll, ...list }: Props) {
  const onOpenChange = (open: boolean) => !open && onClose()
  return (
    <Drawer isOpen={isOpen} onOpenChange={onOpenChange} label="Job queue" width="28rem">
      <DrawerHeader title="Job queue" onOpenChange={onOpenChange} hasDivider />
      {onSetPausedAll && (
        <Stack direction="horizontal" gap={2} vAlign="center" justify="between">
          <Text type="supporting">
            {pausedAll ? 'The whole queue is paused.' : 'Hold every waiting job.'}
          </Text>
          <Button
            label={pausedAll ? 'Resume all' : 'Pause all'}
            variant="secondary"
            size="sm"
            onClick={() => onSetPausedAll(!pausedAll)}
          />
        </Stack>
      )}
      <QueueList {...list} />
    </Drawer>
  )
}
