import type { ReactNode } from 'react'
import { AppShell } from '@astryxdesign/core/AppShell'

type Props = {
  sidebar: ReactNode
  /** SessionTabs; hidden when no tab is open. */
  tabs?: ReactNode
  bottomBar: ReactNode
  /** The page: HomeLanding, ChatView, or a W7/settings page. */
  children: ReactNode
}

/** AC-42: AppShell layout: sidebar left, tab strip over the content, bottom bar under everything. */
export function HarnessShell({ sidebar, tabs, bottomBar, children }: Props): ReactNode {
  return (
    <AppShell sideNav={sidebar}>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
        {tabs && <div style={{ flex: '0 0 auto' }}>{tabs}</div>}
        <div
          style={{
            flex: '1 1 auto',
            minHeight: 0,
            overflowY: 'auto',
            padding: 'var(--spacing-6)',
          }}
        >
          {children}
        </div>
        <div style={{ flex: '0 0 auto' }}>{bottomBar}</div>
      </div>
    </AppShell>
  )
}
