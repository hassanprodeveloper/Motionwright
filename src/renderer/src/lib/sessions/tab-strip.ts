import type { SessionSummary, TabsState } from '@shared/sessions'
import type { TabsResult } from '@shared/ipc/harness/contract-sessions'
import { notImplemented } from './not-implemented'
import type { StatusView } from './status-view'

export type TabItem = {
  id: string
  title: string
  status: StatusView
  unread: boolean
  isActive: boolean
}

/** AC-36: one item per open tab in tab order; a tab whose summary is missing shows "Loading…" idle. */
export function tabItems(tabs: TabsState, sessions: SessionSummary[]): TabItem[] {
  return notImplemented(`tabItems(${tabs.open.length}, ${sessions.length})`)
}

/** What the tab strip shows: the tabs and, after a `tab-limit` result, the "close which tab?" prompt. */
export type TabStripState = { tabs: TabsState; limitPrompt: { requested: string } | null }

export type TabStripAction =
  | { type: 'result'; result: TabsResult }
  | { type: 'tabs'; tabs: TabsState }
  | { type: 'dismiss-limit' }

/** AC-35: `tab-limit` keeps the tabs and opens the prompt; `ok`/`tabs` replace the tabs and close it. */
export function tabStripReducer(state: TabStripState, action: TabStripAction): TabStripState {
  return notImplemented(`tabStripReducer(${state.tabs.open.length}, ${action.type})`)
}

/** AC-35: the `sessions:openTab` input for the tab the user chose to close; null when no prompt is open. */
export function chooseTabToClose(
  state: TabStripState,
  closeId: string,
): { id: string; closeId: string } | null {
  return notImplemented(`chooseTabToClose(${closeId})`)
}
