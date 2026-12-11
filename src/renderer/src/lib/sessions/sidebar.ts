import type { SessionSummary, TabsState } from '@shared/sessions'
import { statusView, type StatusView } from './status-view'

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
  return [...sessions]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id))
    .map((s) => ({
      id: s.id,
      title: s.title,
      status: statusView(s.status),
      unread: s.unread,
      isOpen: tabs.open.includes(s.id),
      isActive: tabs.active === s.id,
    }))
}

/** AC-41: the Home landing's "Recent" list: the first `limit` sessions. */
export function recentSessions(sessions: SessionSummary[], limit = 5): SessionSummary[] {
  return sessions.slice(0, limit)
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
  return input.isFocused && input.session.unread && input.activeId === input.session.id
}
