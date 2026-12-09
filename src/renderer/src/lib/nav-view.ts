import type { ModuleView } from '@shared/modules'

/** Pages the shell can show. Add an id here and an entry below to add a nav item. */
export type Page =
  | 'home'
  | 'gallery'
  | 'collections'
  | 'library'
  | 'brand'
  | 'storage'
  | 'activity'
  | 'settings'
  | 'setup'

export type NavItem = { id: Page; label: string }
export type NavGroup = { title: string; items: NavItem[] }

/** Grouped nav (shell-side-nav template). Extending the nav = adding a row here. */
export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Create',
    items: [
      { id: 'home', label: 'Home' },
      { id: 'gallery', label: 'Gallery' },
      { id: 'collections', label: 'Collections' },
    ],
  },
  {
    title: 'Assets',
    items: [
      { id: 'library', label: 'Library' },
      { id: 'brand', label: 'Brand kits' },
      { id: 'storage', label: 'Storage' },
    ],
  },
]

/** The rail's first row: opens the New with Agent dialog instead of a page. */
export const NEW_LABEL = 'New with Agent'

/** Pinned to the bottom of the rail, above the module-health note. */
export const NAV_FOOTER: NavItem[] = [
  { id: 'activity', label: 'Activity' },
  { id: 'setup', label: 'Setup' },
  { id: 'settings', label: 'Settings' },
]

export const allNavItems = (): NavItem[] => [...NAV_GROUPS.flatMap((g) => g.items), ...NAV_FOOTER]

export type HealthNote = {
  status: 'success' | 'warning' | 'accent' | 'neutral'
  label: string
}

/** One-line module health for the rail footer: only required tools count as problems. */
export function moduleHealthNote(modules: ModuleView[]): HealthNote {
  if (modules.length === 0) return { status: 'neutral', label: 'Checking tools' }
  const busy = modules.some((m) => m.state === 'downloading' || m.state === 'installing')
  if (busy) return { status: 'accent', label: 'Installing tools' }
  const bad = modules.filter(
    (m) => m.required && (m.state === 'missing' || m.state === 'broken'),
  ).length
  if (bad === 0) return { status: 'success', label: 'Tools ready' }
  return { status: 'warning', label: `${bad} ${bad === 1 ? 'tool needs' : 'tools need'} setup` }
}
