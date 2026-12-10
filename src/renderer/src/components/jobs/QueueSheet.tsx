import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer'
import { QueueList } from './QueueList'
import type { QueueListProps } from './QueueList'

type Props = QueueListProps & {
  isOpen: boolean
  onClose: () => void
}

/** The queue as a slide-over from the bottom-bar button; the chat stays mounted underneath. */
export function QueueSheet({ isOpen, onClose, ...list }: Props) {
  const onOpenChange = (open: boolean) => !open && onClose()
  return (
    <Drawer isOpen={isOpen} onOpenChange={onOpenChange} label="Job queue" width="28rem">
      <DrawerHeader title="Job queue" onOpenChange={onOpenChange} hasDivider />
      <QueueList {...list} />
    </Drawer>
  )
}
