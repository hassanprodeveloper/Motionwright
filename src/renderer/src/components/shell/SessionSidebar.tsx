import type { ReactNode } from 'react'
import type { SidebarRow } from '../../lib/sessions/sidebar'
import { notImplemented } from '../../lib/sessions/not-implemented'

type Props = {
  rows: SidebarRow[]
  onNew: () => void
  onOpen: (id: string) => void
  onRename: (id: string) => void
  onDelete: (id: string) => void
  /** Page links (Gallery, Library, Brand kits, Storage, Activity, Setup, Settings), from HarnessShell. */
  nav?: ReactNode
}

/**
 * AC-33: SideNav with "New chat" on top, then every session row (title, StatusDot + label, an
 * unread dot labelled "Unread", a row menu with Rename and Delete), then `nav`. Rows carry
 * `data-session-id`; the active row is selected.
 */
export function SessionSidebar(props: Props): ReactNode {
  return notImplemented(`SessionSidebar(${props.rows.length})`)
}
