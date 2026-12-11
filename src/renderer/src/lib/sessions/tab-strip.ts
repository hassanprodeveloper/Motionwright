import type { SessionSummary, TabsState } from '@shared/sessions'
import type { TabsResult } from '@shared/ipc/harness/contract-sessions'
import { statusView, type StatusView } from './status-view'

export type TabItem = {
  id: string
  title: string
  status: StatusView
  unread: boolean
  isActive: boolean
}

/** AC-36: one item per open tab in tab order; a tab whose summary is missing shows "Loading…" idle. */
export function tabItems(tabs: TabsState, sessions: SessionSummary[]): TabItem[] {
  const byId = new Map(sessions.map((s) => [s.id, s]))
  return tabs.open.map((id) => {
    const s = byId.get(id)
    return {
      id,
      title: s?.title ?? 'Loading…',
      status: statusView(s?.status ?? 'idle'),
      unread: s?.unread ?? false,
      isActive: tabs.active === id,
    }
  })
}

/** What the tab strip shows: the tabs and, after a `tab-limit` result, the "close which tab?" prompt. */
export type TabStripState = { tabs: TabsState; limitPrompt: { requested: string } | null }

export type TabStripAction =
  | { type: 'result'; result: TabsResult }
  | { type: 'tabs'; tabs: TabsState }
  | { type: 'dismiss-limit' }

/** AC-35: `tab-limit` keeps the tabs and opens the prompt; `ok`/`tabs` replace the tabs and close it. */
export function tabStripReducer(state: TabStripState, action: TabStripAction): TabStripState {
  switch (action.type) {
    case 'result':
      return action.result.kind === 'tab-limit'
        ? { tabs: state.tabs, limitPrompt: { requested: action.result.requested } }
        : { tabs: action.result.tabs, limitPrompt: null }
    case 'tabs':
      return { tabs: action.tabs, limitPrompt: null }
    case 'dismiss-limit':
      return { tabs: state.tabs, limitPrompt: null }
  }
}

/** AC-35: the `sessions:openTab` input for the tab the user chose to close; null when no prompt is open. */
export function chooseTabToClose(
  state: TabStripState,
  closeId: string,
): { id: string; closeId: string } | null {
  return state.limitPrompt ? { id: state.limitPrompt.requested, closeId } : null
}
