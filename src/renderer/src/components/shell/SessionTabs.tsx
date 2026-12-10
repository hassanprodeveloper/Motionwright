import type { ReactNode } from 'react'
import type { TabItem } from '../../lib/sessions/tab-strip'
import { notImplemented } from '../../lib/sessions/not-implemented'

type Props = {
  items: TabItem[]
  onActivate: (id: string) => void
  onClose: (id: string) => void
  /** Called with the full new order after a drag. */
  onReorder: (open: string[]) => void
  onNew: () => void
}

/**
 * AC-36: a tab per open session (title, StatusDot, unread dot, close button labelled "Close <title>"),
 * the active one `aria-selected`, and a "New chat" button at the end.
 */
export function SessionTabs(props: Props): ReactNode {
  return notImplemented(`SessionTabs(${props.items.length})`)
}
