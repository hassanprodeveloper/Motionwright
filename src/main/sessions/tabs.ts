import type { TabsState } from '@shared/sessions'
import type { TabsResult } from '@shared/ipc/harness/contract-sessions'
import { notImplemented } from '../harness/not-implemented'

/**
 * Pure tab-strip rules (spec 050 AC-10..AC-13, AC-18). Already open → only activates. Full (MAX_TABS)
 * and no `closeId` → `tab-limit` with the tabs unchanged. `closeId` is closed first, then `id` opens
 * at the end and becomes active; a `closeId` that is not open throws SessionErrors.tabNotOpen.
 */
export function openTab(tabs: TabsState, id: string, closeId?: string): TabsResult {
  return notImplemented(`openTab(${tabs.open.length}, ${id}, ${closeId ?? '-'})`)
}

/** Removes `id`; when it was active the right neighbour, else the left one, else null becomes active. */
export function closeTab(tabs: TabsState, id: string): TabsState {
  return notImplemented(`closeTab(${tabs.open.length}, ${id})`)
}

/** Throws SessionErrors.badOrder unless `open` is a permutation of `tabs.open`. */
export function reorderTabs(tabs: TabsState, open: string[]): TabsState {
  return notImplemented(`reorderTabs(${tabs.open.length}, ${open.length})`)
}

/** Throws SessionErrors.tabNotOpen when `id` is not open. */
export function activateTab(tabs: TabsState, id: string): TabsState {
  return notImplemented(`activateTab(${tabs.open.length}, ${id})`)
}

/** Drops tabs whose session no longer exists, keeping order; a dropped active tab falls back as in closeTab. */
export function pruneTabs(tabs: TabsState, existing: ReadonlySet<string>): TabsState {
  return notImplemented(`pruneTabs(${tabs.open.length}, ${existing.size})`)
}
