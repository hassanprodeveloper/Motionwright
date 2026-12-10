import type { ReactNode } from 'react'
import { notImplemented } from '../../lib/sessions/not-implemented'

type Props = {
  sidebar: ReactNode
  /** SessionTabs; hidden when no tab is open. */
  tabs?: ReactNode
  bottomBar: ReactNode
  /** The page: HomeLanding, ChatView, or a W7/settings page. */
  children: ReactNode
}

/** AC-42: AppShell layout: sidebar left, tab strip over the content, bottom bar under everything. */
export function HarnessShell(props: Props): ReactNode {
  return notImplemented(`HarnessShell(${props.tabs ? 'tabs' : 'no tabs'})`)
}
