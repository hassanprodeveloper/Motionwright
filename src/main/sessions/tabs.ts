import type { TabsState } from '@shared/sessions'
import { MAX_TABS } from '@shared/sessions'
import type { TabsResult } from '@shared/ipc/harness/contract-sessions'
import { SessionErrors } from './types'

/**
 * Pure tab-strip rules (spec 050 AC-10..AC-13, AC-18). Already open → only activates. Full (MAX_TABS)
 * and no `closeId` → `tab-limit` with the tabs unchanged. `closeId` is closed first, then `id` opens
 * at the end and becomes active; a `closeId` that is not open throws SessionErrors.tabNotOpen.
 */
export function openTab(tabs: TabsState, id: string, closeId?: string): TabsResult {
  if (tabs.open.includes(id)) return { kind: 'ok', tabs: { open: [...tabs.open], active: id } }
  let base = tabs
  if (closeId !== undefined) {
    if (!tabs.open.includes(closeId)) throw new Error(SessionErrors.tabNotOpen)
    base = closeTab(tabs, closeId)
  }
  if (base.open.length >= MAX_TABS) return { kind: 'tab-limit', tabs, requested: id }
  return { kind: 'ok', tabs: { open: [...base.open, id], active: id } }
}

/** Removes `id`; when it was active the right neighbour, else the left one, else null becomes active. */
export function closeTab(tabs: TabsState, id: string): TabsState {
  const i = tabs.open.indexOf(id)
  if (i < 0) return tabs
  const open = tabs.open.filter((t) => t !== id)
  if (tabs.active !== id) return { open, active: tabs.active }
  return { open, active: open[i] ?? open[i - 1] ?? null }
}

/** Throws SessionErrors.badOrder unless `open` is a permutation of `tabs.open`. */
export function reorderTabs(tabs: TabsState, open: string[]): TabsState {
  const same =
    open.length === tabs.open.length &&
    new Set(open).size === open.length &&
    open.every((id) => tabs.open.includes(id))
  if (!same) throw new Error(SessionErrors.badOrder)
  return { open: [...open], active: tabs.active }
}

/** Throws SessionErrors.tabNotOpen when `id` is not open. */
export function activateTab(tabs: TabsState, id: string): TabsState {
  if (!tabs.open.includes(id)) throw new Error(SessionErrors.tabNotOpen)
  return { open: [...tabs.open], active: id }
}

/** Drops tabs whose session no longer exists, keeping order; a dropped active tab falls back as in closeTab. */
export function pruneTabs(tabs: TabsState, existing: ReadonlySet<string>): TabsState {
  return tabs.open.filter((id) => !existing.has(id)).reduce(closeTab, tabs)
}
