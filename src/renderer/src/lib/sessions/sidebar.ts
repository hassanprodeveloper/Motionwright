import type { SessionSummary, TabsState } from '@shared/sessions'
import { notImplemented } from './not-implemented'
import type { StatusView } from './status-view'

export type SidebarRow = {
  id: string
  title: string
  status: StatusView
  unread: boolean
  isOpen: boolean
  isActive: boolean
}

/** AC-32: one row per session, newest activity (`updatedAt`) first, ties by id. */
export function sidebarRows(sessions: SessionSummary[], tabs: TabsState): SidebarRow[] {
  return notImplemented(`sidebarRows(${sessions.length}, ${tabs.open.length})`)
}

/** AC-41: the Home landing's "Recent" list: the first `limit` sessions. */
export function recentSessions(sessions: SessionSummary[], limit = 5): SessionSummary[] {
  return notImplemented(`recentSessions(${sessions.length}, ${limit})`)
}

/**
 * AC-43: mark read when the session is the active tab, the window has focus and it is unread.
 * Called when the active tab, focus or the session summary changes.
 */
export function shouldMarkRead(input: {
  activeId: string | null
  isFocused: boolean
  session: SessionSummary
}): boolean {
  return notImplemented(`shouldMarkRead(${input.session.id})`)
}
