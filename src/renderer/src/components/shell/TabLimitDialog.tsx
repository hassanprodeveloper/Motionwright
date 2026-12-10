import type { ReactNode } from 'react'
import type { TabItem } from '../../lib/sessions/tab-strip'
import { notImplemented } from '../../lib/sessions/not-implemented'

type Props = {
  isOpen: boolean
  items: TabItem[]
  onChoose: (closeId: string) => void
  onCancel: () => void
}

/** AC-36: "Close a tab to open this chat" listing every open tab's title as a choice, plus Cancel. */
export function TabLimitDialog(props: Props): ReactNode {
  return notImplemented(`TabLimitDialog(${props.items.length})`)
}
