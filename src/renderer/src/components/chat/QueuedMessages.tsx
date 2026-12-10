import type { ReactNode } from 'react'
import type { QueuedMessage } from '@shared/blocks-stream'
import { notImplemented } from '../../lib/sessions/not-implemented'

type Props = { queue: QueuedMessage[]; onCancel: (queuedId: string) => void }

/** AC-40: a card per waiting message ("Queued" or "Sending now") with a "Remove" button; nothing when empty. */
export function QueuedMessages(props: Props): ReactNode {
  return notImplemented(`QueuedMessages(${props.queue.length})`)
}
